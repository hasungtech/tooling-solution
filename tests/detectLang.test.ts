import { test } from 'node:test';
import assert from 'node:assert/strict';
import { detectLang } from '../lib/detectLang';

test('detectLang — 문자 체계로 분명한 언어', () => {
  assert.equal(detectLang('실리콘 오링 150 x 3 스팀에서 새요'), 'ko');
  assert.equal(detectLang('AS568-214 のFKMを100個お願いします'), 'ja');
  assert.equal(detectLang('我们需要 JIS P22 HNBR 100个，用在液压缸里'), 'zh');
  assert.equal(detectLang('我們需要報價，這個尺寸請確認'), 'zh-tw');
  assert.equal(detectLang('نحتاج إلى حلقات مانعة للتسرب'), 'ar');
  assert.equal(detectLang('Нам нужны уплотнительные кольца 100 штук'), 'ru');
  assert.equal(detectLang('हमें 100 ओ-रिंग चाहिए'), 'hi');
});

test('detectLang — 라틴 문자는 낱말 2개 이상일 때만', () => {
  assert.equal(detectLang('We need 100 pcs AS568-214 for hot oil, please quote'), 'en');
  assert.equal(detectLang('Wir brauchen bitte ein Angebot für 100 Stück'), 'de');
  assert.equal(detectLang('Necesito una cotización para 50 piezas por favor'), 'es');
  assert.equal(detectLang('Chúng tôi cần báo giá vòng đệm cao su'), 'vi');
});

test('detectLang — 품번·치수만 쓴 글은 바꾸지 않는다', () => {
  assert.equal(detectLang('AS568-214 FKM 100'), null);
  assert.equal(detectLang('150 x 3'), null);
  assert.equal(detectLang('P22 NBR'), null);
});
