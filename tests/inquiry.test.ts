// 문의서(견적 목록) — 2026-11-28 대표 결정: 문의창 하나 + 문의서 표, 재질·수량은 비어도 접수, «살 것»과 «물어본 것» 구분.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { applyOps, counts, editLine, type InqLine } from '../lib/inquiry';
import { aiOps, readTicketLines, respOps, ticketLinesText, ticketTag } from '../lib/inquiryServer';
import { INQ_T } from '../lib/inquiryI18n';
import { LANGS, T } from '../lib/i18n';
import { analyzeText } from '../lib/triage';

const sheetOf = (ops: Parameters<typeof applyOps>[1]) => applyOps([], ops).sheet;

