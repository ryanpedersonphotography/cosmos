import './CharacterCards.css';

interface Character {
  name: string;
  role: string;
  note: string;
}

interface CharacterCardsParams {
  characters?: Character[];
}

const DEFAULT_CHARACTERS: Character[] = [
  { name: 'Ada', role: 'Protagonist', note: 'Driven, methodical, secretly impulsive.' },
  { name: 'Marlon', role: 'Foil', note: 'Charming on the surface; resentful underneath.' },
  { name: 'Nia', role: 'Mentor', note: 'Knows when to disappear from the page.' },
];

/**
 * CharacterCards — read-only card grid summarizing characters in the
 * current story. Real story-workspace would persist these; the POC seeds
 * defaults to keep the surface area small.
 */
export function CharacterCards({ params }: { params?: CharacterCardsParams }) {
  const characters = params?.characters ?? DEFAULT_CHARACTERS;
  return (
    <ul className="char-cards" aria-label="Characters">
      {characters.map((c) => (
        <li key={c.name} className="char-card">
          <header>
            <span className="char-name">{c.name}</span>
            <span className="char-role">{c.role}</span>
          </header>
          <p className="char-note">{c.note}</p>
        </li>
      ))}
    </ul>
  );
}
