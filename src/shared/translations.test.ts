import { readdirSync, readFileSync } from 'node:fs';
import ts from 'typescript';
import { expect, it } from 'vitest';
import { translations } from './translations';
import { teamRoleLabel } from './team-role-label';

it('provides the same non-empty keys in English, Arabic, and French', () => {
  const keys = Object.keys(translations.en).sort();
  for (const dictionary of Object.values(translations)) {
    expect(Object.keys(dictionary).sort()).toEqual(keys);
    expect(
      Object.values(dictionary).every((value) => value.trim().length > 0),
    ).toBe(true);
  }
});

it('localizes known team roles but leaves new server values alone', () => {
  const translate = (key: keyof typeof translations.ar) => translations.ar[key];
  expect(teamRoleLabel(translate, 'Intern')).toBe('متدرّب');
  expect(teamRoleLabel(translate, 'Unknown server role')).toBe(
    'Unknown server role',
  );
});

it('preserves Arabic script and French accents', () => {
  for (const [key, value] of Object.entries(translations.ar)) {
    expect(value, key).toMatch(/\p{Script=Arabic}/u);
    expect(value, key).not.toMatch(/[?\uFFFD]/u);
  }
  for (const [key, value] of Object.entries(translations.fr)) {
    expect(value, key).not.toMatch(/\?{2,}|\uFFFD|\u00C3.|\u00C2./u);
  }
  expect(translations.fr.createdTasks).toBe('Tâches créées');
  expect(translations.fr.dashboardEmpty).toBe(
    'Aucune donnée de tableau de bord reçue.',
  );
});

it('keeps static JSX copy and accessibility labels in the dictionaries', () => {
  const findings: string[] = [];
  for (const file of readdirSync('src', {
    recursive: true,
    encoding: 'utf8',
  })) {
    if (
      !file.endsWith('.tsx') ||
      file.includes('.test.') ||
      /^dev[\\/]/.test(file)
    )
      continue;
    const source = ts.createSourceFile(
      file,
      readFileSync('src/' + file, 'utf8'),
      ts.ScriptTarget.Latest,
      true,
      ts.ScriptKind.TSX,
    );
    function inspect(node: ts.Node) {
      const value = ts.isJsxText(node)
        ? node.text.replace(/&[a-z]+;/gi, '').trim()
        : ts.isJsxAttribute(node) &&
            /^(aria-label|alt|label|placeholder|title)$/.test(
              node.name.getText(source),
            ) &&
            node.initializer &&
            ts.isStringLiteral(node.initializer)
          ? node.initializer.text
          : '';
      if (
        /[a-z]{2,}/i.test(value) &&
        value !== 'CollabSpace' &&
        value !== 'Collabspace' &&
        !Object.hasOwn(translations.en, value)
      )
        findings.push(file + ': ' + value);
      ts.forEachChild(node, inspect);
    }
    inspect(source);
  }
  expect(findings).toEqual([]);
});
