import { expect, test } from '@playwright/test';
import type { Locator, Page } from '@playwright/test';

const NOVO_JOGO = /adicionar último jogo/i;
const SALVAR = /salvar jogo/i;

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    window.localStorage.clear();
  });
  await page.goto('/');
});

/** Abre o formulário e devolve o form para os seletores relativos. */
async function abrirFormulario(page: Page): Promise<Locator> {
  await page.getByRole('button', { name: NOVO_JOGO }).click();
  const form = page.locator('form.painel');
  await expect(form).toBeVisible();
  return form;
}

test('preview calcula 3 pontos numa vitória em jogo normal', async ({ page }) => {
  const form = await abrirFormulario(page);

  await form.getByLabel('Camisa usada').selectOption('branca-22');
  await form.getByLabel('Resultado').selectOption('vitoria');
  await form.getByLabel('Tipo de jogo').selectOption('normal');

  await expect(form.locator('.preview')).toContainText('peso 1');
  await expect(form.locator('.preview')).toContainText('3 pontos');
});

test('preview aplica peso 5 em clássico de mata-mata', async ({ page }) => {
  const form = await abrirFormulario(page);

  await form.getByLabel('Resultado').selectOption('vitoria');
  await form.getByLabel('Tipo de jogo').selectOption('mata-mata');
  await form.getByLabel('Sim').check();

  await expect(form.getByLabel('Sim')).toBeChecked();
  await expect(form.getByLabel('Não')).not.toBeChecked();
  await expect(form.locator('.preview')).toContainText('peso 5');
  await expect(form.locator('.preview')).toContainText('15 pontos');
});

test('preview aplica peso 6 em final clássica', async ({ page }) => {
  const form = await abrirFormulario(page);

  await form.getByLabel('Resultado').selectOption('vitoria');
  await form.getByLabel('Tipo de jogo').selectOption('final');
  await form.getByLabel('Sim').check();

  await expect(form.locator('.preview')).toContainText('peso 6');
  await expect(form.locator('.preview')).toContainText('18 pontos');
});

test('preview da vitória nos pênaltis vale 1,5 por peso', async ({ page }) => {
  const form = await abrirFormulario(page);

  await form.getByLabel('Resultado').selectOption('vitoria');
  await form.getByLabel('Fase do jogo').selectOption('penaltis');

  await expect(form.locator('.preview')).toContainText('1,5');
});

test('fase continua disponível na derrota e altera os pontos', async ({ page }) => {
  const form = await abrirFormulario(page);

  await form.getByLabel('Resultado').selectOption('derrota');
  await expect(form.getByLabel('Fase do jogo')).toBeVisible();

  await form.getByLabel('Fase do jogo').selectOption('penaltis');

  const preview = form.locator('.preview');
  await expect(preview).toContainText('Derrota pênaltis');
  await expect(preview).toContainText('1,5');
  await expect(preview).toContainText('-1,5 pontos');
  await expect(preview.locator('strong')).toHaveClass(/negativo/);
});

test('registra vitória e atualiza o ranking', async ({ page }) => {
  const linha = page.getByRole('row', { name: /Branca 22/ });
  await expect(linha).toBeVisible();
  const antes = await linha.innerText();

  const form = await abrirFormulario(page);
  await form.getByLabel('Camisa usada').selectOption('branca-22');
  await form.getByLabel('Resultado').selectOption('vitoria');
  await form.getByLabel('Adversário (opcional)').fill('Vasco');
  await form.getByRole('button', { name: SALVAR }).click();

  await expect(page.getByText(/3 pontos somados/i)).toBeVisible();
  await expect(linha).not.toHaveText(antes);
  await expect(page.getByRole('button', { name: NOVO_JOGO })).toBeVisible();
});

test('registra derrota e desconta pontos', async ({ page }) => {
  const form = await abrirFormulario(page);
  await form.getByLabel('Camisa usada').selectOption('branca-22');
  await form.getByLabel('Resultado').selectOption('derrota');
  await form.getByRole('button', { name: SALVAR }).click();

  await expect(page.getByText(/pontos descontados/i)).toBeVisible();
});

test('histórico mostra o jogo gravado sem campo vazio', async ({ page }) => {
  const form = await abrirFormulario(page);
  await form.getByLabel('Camisa usada').selectOption('preta');
  await form.getByLabel('Resultado').selectOption('vitoria');
  await form.getByLabel('Adversário (opcional)').fill('Vasco');
  await form.getByRole('button', { name: SALVAR }).click();

  await page.getByRole('button', { name: /histórico de jogos/i }).click();

  await expect(page.getByRole('columnheader', { name: /peso/i })).toBeVisible();

  const linha = page.getByRole('row', { name: /Preta/ });
  await expect(linha).toBeVisible();
  await expect(linha).not.toContainText(/undefined|NaN|\{|\}/);
});

test('cancelar fecha o formulário sem gravar', async ({ page }) => {
  const form = await abrirFormulario(page);
  await form.getByRole('button', { name: /cancelar/i }).click();

  await expect(form).toBeHidden();
  await expect(page.getByRole('button', { name: NOVO_JOGO })).toBeVisible();
  await expect(page.getByText(/pontos somados/i)).toHaveCount(0);
});