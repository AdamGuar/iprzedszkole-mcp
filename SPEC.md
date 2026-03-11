# SPEC

## Purpose

This document defines the business behavior and tool contracts for the read-only MCP integration with `iprzedszkole.progman.pl`.

Scope in this spec:
- announcements (`tablica ogloszen`)
- messages (`wiadomosci`)
- meal plan (`jadlospis`)

Out of scope:
- sending messages
- any write operation

## Business Rules

1. Server is read-only.
2. Server authenticates with parent credentials and uses session cookies.
3. If `childId` is not provided in tool input, server uses `PRZEDSZKOLE_CHILD_ID`.
4. All tool outputs should be normalized, stable JSON objects.
5. On expired session, server should re-login and retry once.

## HAR-Proven Endpoint Mapping

- `POST /iprzedszkole/Pages/PanelRodzica/Ogloszenia/ws_Ogloszenia.asmx/pobierzListeDziecka`
- `POST /iprzedszkole/Pages/PanelRodzica/Jadlospis/ws_JadlospisPr.asmx/pobierzListe`
- `POST /iprzedszkole/Pages/Komunikator/ws_Komunikator.asmx/GetListDataOdebrane`
- `POST /iprzedszkole/Pages/Komunikator/ws_Komunikator.asmx/GetListDataWyslane`
- `POST /iprzedszkole/Pages/Komunikator/ws_Komunikator.asmx/pobierzRekord`

## Tool Contracts

## `get_announcements`

Input:
- `childId?: string`
- `page?: number` default `1`
- `pageSize?: number` default `10`, max `50`
- `all?: boolean` default `true`

Output (array):
- `id: string`
- `author: string | null`
- `title: string | null`
- `content: string | null`
- `eventDate: string | null`
- `addedAt: string | null`

## `get_meal_plan`

Input:
- `childId?: string`
- `weekOffset?: number` default `0`, range `-52..52`

Output (array):
- `date: string | null`
- `weekday: string | null`
- `isToday: boolean`
- `isFreeDay: boolean`
- `meals: { name: string | null; description: string | null }[]`

## `get_messages`

Input:
- `box?: "inbox" | "outbox"` default `"inbox"`
- `page?: number` default `0`
- `pageSize?: number` default `20`, max `100`

Output (array):
- `id: number | null`
- `subject: string | null`
- `sender: string | null`
- `sentAt: string | null`
- `isNew: boolean`
- `hasAttachment: boolean`
- `preview: string | null`

## `get_message_detail`

Input:
- `messageId: number` (positive integer)

Output:
- `id: number | null`
- `subject: string | null`
- `sender: string | null`
- `recipients: string[]`
- `sentAt: string | null`
- `body: string | null`
- `attachments: { name: string; id?: string | number | null }[]`

## Error Contract

Standard error payload fields:
- `code`
- `message`
- `retriable`
- `details` (optional)

Codes:
- `BAD_INPUT`
- `AUTH_FAILED`
- `UPSTREAM_UNAVAILABLE`
- `PARSE_ERROR`
- `INTERNAL`
