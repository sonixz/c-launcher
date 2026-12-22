/** Turns one value into one shell argument. Pure, and tested against real shells. */

export type Shell = 'posix' | 'powershell';

// `=` and `~` are left out on purpose: zsh expands a leading `=`, every shell a leading `~`.
const POSIX_BARE = /^[A-Za-z0-9_@%+:,./-]+$/;
const POWERSHELL_BARE = /^[A-Za-z_./][A-Za-z0-9_./:\\-]*$/;
// PowerShell treats the four curly single quotes as quotes too.
const POWERSHELL_QUOTES = /['\u2018\u2019\u201A\u201B]/g;

export function quotePosix(value: string): string {
  return POSIX_BARE.test(value) ? value : `'${value.replaceAll("'", `'\\''`)}'`;
}

export function quotePowerShell(value: string): string {
  return POWERSHELL_BARE.test(value) ? value : `'${value.replace(POWERSHELL_QUOTES, '$&$&')}'`;
}

export function quoteArg(value: string, shell: Shell): string {
  return shell === 'posix' ? quotePosix(value) : quotePowerShell(value);
}

/**
 * Quotes a path and keeps a leading `~/` meaning “home”, which quotes would turn off.
 * POSIX only: PowerShell does not reliably expand `~` for other programs.
 */
export function quotePath(path: string, shell: Shell): string {
  if (shell === 'posix' && path.startsWith('~/') && path.length > 2) {
    return `~/${quotePosix(path.slice(2))}`;
  }
  return quoteArg(path, shell);
}

// Control, line-separator and text-direction characters: a command must read as it runs.
const UNSAFE_CHARACTERS = /[\p{Cc}\u2028\u2029\u200E\u200F\u202A-\u202E\u2066-\u2069]/u;
// Characters Windows PowerShell or a .cmd shim can reinterpret even inside quotes.
const POWERSHELL_UNSAFE = /["&|<>^%!]/;

/** Says why a free-text value cannot become an argument, or returns undefined when it can. */
export function argProblem(value: string, shell: Shell): string | undefined {
  if (UNSAFE_CHARACTERS.test(value)) {
    return 'Remove line breaks and invisible characters.';
  }
  if (value.startsWith('-')) {
    return 'Start with something other than “-”, or Claude Code reads it as an option.';
  }
  if (shell === 'powershell') {
    if (POWERSHELL_UNSAFE.test(value)) {
      return 'PowerShell can misread these characters: " & | < > ^ % !. Remove them.';
    }
    if (value.endsWith('\\')) {
      return 'Remove the “\\” at the end: PowerShell can misread it.';
    }
  }
  return undefined;
}
