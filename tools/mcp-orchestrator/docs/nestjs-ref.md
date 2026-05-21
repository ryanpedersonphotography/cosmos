# NestJS Reference (for @nx/nest)

> Version: NestJS 11.x | Node.js: 20+ | TypeScript: 5+
> Cosmos context: Backend services via @nx/nest generators in NX workspace.

---

## Core Architecture

```
AppModule (root)
├── Feature modules (domain-organized)
│   ├── Controllers (HTTP routing)
│   ├── Services (business logic, @Injectable)
│   └── Providers (DB repos, external clients)
├── Guards (auth/authz)
├── Interceptors (transform response, logging)
├── Pipes (validation, transformation)
└── Filters (exception handling)
```

Request pipeline order:
```
Middleware → Guards → Interceptors (before) → Pipes → Route Handler → Interceptors (after) → Filters (on error)
```

---

## Module

```ts
import { Module } from '@nestjs/common';
import { UsersController } from './users.controller';
import { UsersService } from './users.service';

@Module({
  imports: [],                    // Other modules this module depends on
  controllers: [UsersController], // HTTP route handlers
  providers: [UsersService],      // Injectable services
  exports: [UsersService],        // Make available to importing modules
})
export class UsersModule {}
```

### Global Module

```ts
@Global()
@Module({
  providers: [ConfigService],
  exports: [ConfigService],
})
export class ConfigModule {}
```

### Dynamic Module

```ts
@Module({})
export class DatabaseModule {
  static forRoot(options: DbOptions): DynamicModule {
    return {
      module: DatabaseModule,
      providers: [
        { provide: 'DB_OPTIONS', useValue: options },
        DatabaseService,
      ],
      exports: [DatabaseService],
    };
  }
}
```

---

## Controller

```ts
import { Controller, Get, Post, Put, Delete, Param, Body, Query, HttpCode, Header } from '@nestjs/common';

@Controller('users')                    // Route prefix: /users
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  @Get()                                // GET /users
  findAll(@Query('limit') limit: number) {
    return this.usersService.findAll(limit);
  }

  @Get(':id')                           // GET /users/:id
  findOne(@Param('id') id: string) {
    return this.usersService.findOne(id);
  }

  @Post()                               // POST /users
  @HttpCode(201)
  create(@Body() createUserDto: CreateUserDto) {
    return this.usersService.create(createUserDto);
  }

  @Put(':id')                           // PUT /users/:id
  update(@Param('id') id: string, @Body() dto: UpdateUserDto) {
    return this.usersService.update(id, dto);
  }

  @Delete(':id')                        // DELETE /users/:id
  remove(@Param('id') id: string) {
    return this.usersService.remove(id);
  }
}
```

---

## Service / Provider

```ts
import { Injectable, NotFoundException } from '@nestjs/common';

@Injectable()
export class UsersService {
  constructor(
    @Inject('USER_REPOSITORY') private readonly userRepo: Repository<User>,
  ) {}

  async findAll(limit = 20): Promise<User[]> {
    return this.userRepo.find({ take: limit });
  }

  async findOne(id: string): Promise<User> {
    const user = await this.userRepo.findOneBy({ id });
    if (!user) throw new NotFoundException(`User ${id} not found`);
    return user;
  }

  async create(dto: CreateUserDto): Promise<User> {
    const user = this.userRepo.create(dto);
    return this.userRepo.save(user);
  }
}
```

### Custom Providers

```ts
@Module({
  providers: [
    { provide: 'API_KEY', useValue: 'abc123' },          // Value
    { provide: Logger, useClass: CustomLogger },           // Class
    { provide: 'CONFIG', useFactory: (env) => ({           // Factory
        dbUrl: env.get('DATABASE_URL'),
      }), inject: [ConfigService] },
    { provide: 'ALIAS', useExisting: UsersService },       // Alias
  ],
})
```

---

## DTO Validation (class-validator + class-transformer)

```ts
import { IsString, IsEmail, IsOptional, MinLength, IsUUID } from 'class-validator';
import { Transform, Exclude, Expose } from 'class-transformer';

export class CreateUserDto {
  @IsString()
  @MinLength(2)
  name: string;

  @IsEmail()
  email: string;

  @IsOptional()
  @IsString()
  bio?: string;
}

export class UpdateUserDto extends PartialType(CreateUserDto) {}

// Response DTO (transform outbound)
export class UserResponseDto {
  @Expose()
  id: string;

  @Expose()
  name: string;

  @Exclude()             // Strip sensitive fields
  passwordHash: string;
}
```

Enable globally in `main.ts`:

```ts
app.useGlobalPipes(new ValidationPipe({
  whitelist: true,        // Strip unknown properties
  forbidNonWhitelisted: true,
  transform: true,        // Auto-transform to DTO class instances
}));
```

---

## Guards

```ts
import { CanActivate, ExecutionContext, Injectable, UnauthorizedException } from '@nestjs/common';

@Injectable()
export class AuthGuard implements CanActivate {
  canActivate(context: ExecutionContext): boolean | Promise<boolean> {
    const request = context.switchToHttp().getRequest();
    const token = request.headers.authorization?.split(' ')[1];
    if (!token) throw new UnauthorizedException();
    return this.validateToken(token);
  }
}

// Apply to controller or method
@UseGuards(AuthGuard)
@Controller('admin')
export class AdminController {}
```

---

## Interceptors

```ts
import { CallHandler, ExecutionContext, Injectable, NestInterceptor } from '@nestjs/common';
import { Observable, tap, map } from 'rxjs';

@Injectable()
export class LoggingInterceptor implements NestInterceptor {
  intercept(context: ExecutionContext, next: CallHandler): Observable<any> {
    const now = Date.now();
    return next.handle().pipe(
      tap(() => console.log(`${Date.now() - now}ms`)),
    );
  }
}

// Transform response shape
@Injectable()
export class TransformInterceptor implements NestInterceptor {
  intercept(context: ExecutionContext, next: CallHandler) {
    return next.handle().pipe(
      map(data => ({ data, timestamp: new Date().toISOString() })),
    );
  }
}
```

---

## Pipes

```ts
import { PipeTransform, Injectable, BadRequestException } from '@nestjs/common';

@Injectable()
export class ParseUUIDPipe implements PipeTransform {
  transform(value: string) {
    const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
    if (!uuidRegex.test(value)) {
      throw new BadRequestException(`"${value}" is not a valid UUID`);
    }
    return value;
  }
}

// Built-in pipes: ValidationPipe, ParseIntPipe, ParseUUIDPipe,
//                 ParseBoolPipe, ParseArrayPipe, DefaultValuePipe
```

---

## Exception Filters

```ts
import { ExceptionFilter, Catch, ArgumentsHost, HttpException } from '@nestjs/common';

@Catch(HttpException)
export class HttpExceptionFilter implements ExceptionFilter {
  catch(exception: HttpException, host: ArgumentsHost) {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse();
    const status = exception.getStatus();

    response.status(status).json({
      statusCode: status,
      message: exception.message,
      timestamp: new Date().toISOString(),
    });
  }
}

// Built-in exceptions: BadRequestException, UnauthorizedException,
//   ForbiddenException, NotFoundException, ConflictException,
//   InternalServerErrorException, ServiceUnavailableException
```

---

## WebSocket Gateways

```ts
import { WebSocketGateway, SubscribeMessage, MessageBody,
         ConnectedSocket, OnGatewayInit, OnGatewayConnection,
         OnGatewayDisconnect, WebSocketServer } from '@nestjs/websockets';
import { Server, Socket } from 'socket.io';

@WebSocketGateway({ cors: true, namespace: '/events' })
export class EventsGateway implements OnGatewayConnection, OnGatewayDisconnect {
  @WebSocketServer()
  server: Server;

  handleConnection(client: Socket) {
    console.log(`Client connected: ${client.id}`);
  }

  handleDisconnect(client: Socket) {
    console.log(`Client disconnected: ${client.id}`);
  }

  @SubscribeMessage('message')
  handleMessage(@MessageBody() data: string, @ConnectedSocket() client: Socket) {
    this.server.emit('message', data);      // Broadcast
    return { event: 'message', data };       // Acknowledge sender
  }

  // Guards work with gateways
  @UseGuards(WsAuthGuard)
  @SubscribeMessage('admin')
  handleAdmin(@MessageBody() data: any) {
    return data;
  }
}
```

---

## ORM Integration Patterns

### Prisma (Recommended for New Projects)

```ts
// prisma.service.ts
@Injectable()
export class PrismaService extends PrismaClient implements OnModuleInit {
  async onModuleInit() { await this.$connect(); }
}

// users.service.ts
@Injectable()
export class UsersService {
  constructor(private prisma: PrismaService) {}
  findAll() { return this.prisma.user.findMany(); }
}
```

### Drizzle

```ts
import { drizzle } from 'drizzle-orm/node-postgres';
import * as schema from './schema';

@Module({
  providers: [{
    provide: 'DB',
    useFactory: () => drizzle(process.env.DATABASE_URL!, { schema }),
  }],
})
```

### TypeORM

```ts
@Module({
  imports: [
    TypeOrmModule.forRoot({ type: 'postgres', url: process.env.DATABASE_URL, entities: [User] }),
    TypeOrmModule.forFeature([User]),
  ],
})
```

---

## @nx/nest Generators

```bash
# Application
pnpm nx g @nx/nest:application --name=api --directory=apps/api

# Module
pnpm nx g @nx/nest:module --name=users --project=api

# Controller
pnpm nx g @nx/nest:controller --name=users --project=api

# Service
pnpm nx g @nx/nest:service --name=users --project=api

# Library
pnpm nx g @nx/nest:library --name=shared-models --directory=libs/shared/models
```

### NX Targets

```bash
pnpm nx serve api            # Dev server with watch
pnpm nx build api            # Production build
pnpm nx test api             # Unit tests
pnpm nx lint api             # ESLint
```

---

## Common Patterns

### Config with @nestjs/config

```ts
@Module({
  imports: [ConfigModule.forRoot({ isGlobal: true, envFilePath: '.env' })],
})
export class AppModule {}

// Usage
@Injectable()
export class MyService {
  constructor(private config: ConfigService) {}
  getDbUrl() { return this.config.get<string>('DATABASE_URL'); }
}
```

### CQRS Pattern

```ts
// Commands and queries via @nestjs/cqrs
@CommandHandler(CreateUserCommand)
export class CreateUserHandler implements ICommandHandler<CreateUserCommand> {
  async execute(command: CreateUserCommand) { /* ... */ }
}
```

### Health Checks

```ts
import { HealthCheckService, HttpHealthIndicator, TypeOrmHealthIndicator } from '@nestjs/terminus';

@Controller('health')
export class HealthController {
  constructor(private health: HealthCheckService, private db: TypeOrmHealthIndicator) {}

  @Get()
  check() {
    return this.health.check([() => this.db.pingCheck('database')]);
  }
}
```
