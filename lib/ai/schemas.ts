import { Type, type Schema } from "@google/genai";

// 생성기들이 공유하는 응답 스키마 + 결과 타입.

export type Cup = { cupName: string; nabiLine: string };
export const CUP_SCHEMA: Schema = {
  type: Type.OBJECT,
  properties: {
    cupName: { type: Type.STRING },
    nabiLine: { type: Type.STRING },
  },
  required: ["cupName", "nabiLine"],
};

export const GREETING_SCHEMA: Schema = {
  type: Type.OBJECT,
  properties: { greeting: { type: Type.STRING } },
  required: ["greeting"],
};

export type FlowLeadIns = { drink: string; mode: string; need: string; worry: string };
export const FLOW_LEADINS_SCHEMA: Schema = {
  type: Type.OBJECT,
  properties: {
    drink: { type: Type.STRING },
    mode: { type: Type.STRING },
    need: { type: Type.STRING },
    worry: { type: Type.STRING },
  },
  required: ["drink", "mode", "need", "worry"],
};
