import { stdin, stdout } from 'node:process';
import { createAdminUser } from '../services/userService.js';
import { writeAuditLog } from '../services/auditService.js';

function parseUsername() {
  const args = process.argv.slice(2);

  // Support both forms:
  //   node create-admin.js --username admin
  //   node create-admin.js admin
  // Some npm/Windows combinations forward the value but drop the flag.
  const flagIndex = args.findIndex((argument) => argument === '--username' || argument === '-u');
  if (flagIndex >= 0) {
    const value = args[flagIndex + 1];
    return value && !value.startsWith('-') ? value : null;
  }

  return args.find((argument) => argument && !argument.startsWith('-')) ?? null;
}

function askHidden(promptText) {
  return new Promise((resolve, reject) => {
    if (!stdin.isTTY || typeof stdin.setRawMode !== 'function') {
      reject(new Error('To polecenie wymaga terminala interaktywnego.'));
      return;
    }

    stdout.write(promptText);
    stdin.setRawMode(true);
    stdin.resume();
    stdin.setEncoding('utf8');
    let value = '';

    const finish = (error = null) => {
      stdin.setRawMode(false);
      stdin.pause();
      stdin.removeListener('data', onData);
      stdout.write('\n');
      if (error) reject(error);
      else resolve(value);
    };

    const onData = (character) => {
      if (character === '\u0003') return finish(new Error('Przerwano.'));
      if (character === '\r' || character === '\n') return finish();
      if (character === '\u007f' || character === '\b') {
        value = value.slice(0, -1);
        return;
      }
      if (character >= ' ' && character !== '\u007f') value += character;
    };

    stdin.on('data', onData);
  });
}

try {
  const username = parseUsername();
  if (!username) {
    throw new Error('Podaj login: npm run admin:create -- --username admin');
  }

  const password = await askHidden('Hasło (min. 12 znaków): ');
  const confirmation = await askHidden('Powtórz hasło: ');
  if (password !== confirmation) throw new Error('Podane hasła nie są identyczne.');

  const user = await createAdminUser(username, password);
  await writeAuditLog({
    actor: { id: null, username: 'system-cli' },
    action: 'admin.account_created',
    resource: user.id,
    result: 'success',
    details: { username: user.username, role: user.role }
  });

  stdout.write(`Utworzono konto administratora „${user.username}”.\n`);
} catch (error) {
  console.error(`Nie udało się utworzyć konta: ${error.message}`);
  process.exitCode = 1;
}
