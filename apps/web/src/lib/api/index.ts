import { z } from "zod";
import { AI_TIMEOUT_MS, request, requestPage } from "./client";
import * as s from "./schemas";

const ai = (body: unknown) => ({ method: "POST", body, timeoutMs: AI_TIMEOUT_MS }) as const;

export const login = (input: s.LoginInput) =>
  request("/auth/login", s.authTokenSchema, { method: "POST", body: input });

export const register = (input: s.RegisterInput) =>
  request("/auth/register", s.authTokenSchema, { method: "POST", body: input });

export const logout = () => request("/auth/logout", z.null(), { method: "POST" });

export const getMe = () => request("/me", s.userSchema);

export const askAssistant = (question: string) =>
  request("/assistant/query", s.assistantAnswerSchema, ai({ question }));

export const generateEvent = (input: s.EventInput) =>
  request("/events/generate", s.generatedEventPlanSchema, ai(input));

export const saveEvent = (generationId: number) =>
  request("/events", s.eventDetailSchema, { method: "POST", body: { generation_id: generationId } });

export const listEvents = (page = 1) => requestPage(`/events?page=${page}`, s.eventSchema);

export const getEvent = (id: number) => request(`/events/${id}`, s.eventDetailSchema);

export const generateExpression = (input: s.ExpressionInput) =>
  request("/expressions/generate", s.expressionResultSchema, ai(input));

export const listHistory = (page = 1, type?: s.GenerationType) =>
  requestPage(`/history?page=${page}${type ? `&type=${type}` : ""}`, s.historySchema);

export const getHistory = (id: number) => request(`/history/${id}`, s.historyDetailSchema);

export { ApiError } from "./client";
export { clearToken, getToken, setToken, subscribeToken } from "./token";
export type * from "./schemas";
