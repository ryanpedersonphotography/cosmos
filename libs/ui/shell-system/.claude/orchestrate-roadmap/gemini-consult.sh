#!/bin/bash
# One-shot Gemini consult. Used as fallback before declaring UNFIXABLE.
# Usage: gemini-consult.sh <prompt-file>
# Reads the prompt from the given file, runs gemini -p in headless mode,
# strips extension/MCP noise, prints the actual model response.

set -u
PROMPT_FILE="${1:-}"
if [ -z "$PROMPT_FILE" ] || [ ! -f "$PROMPT_FILE" ]; then
  echo "ERROR: prompt file required: $0 <prompt-file>" >&2
  exit 2
fi

if ! command -v gemini >/dev/null 2>&1; then
  echo "ERROR: gemini CLI not on PATH" >&2
  exit 3
fi

gemini -p "$(cat "$PROMPT_FILE")" 2>/dev/null \
  | grep -vE '^\[ExtensionManager\]|^Ripgrep is not available|^MCP issues|^Discarding invalid hook'
