# Payments

DUONEAR can create payments in two ways. `PAYMENT_BACKEND` selects the way for new orders, and `payments.provider` records it for each order.

| `PAYMENT_BACKEND` | Provider | Who talks to Mayar |
|---|---|---|
| not set (default) | `mayar` | DUONEAR itself |
| `payrecon` | `payrecon` | [PayRecon](https://github.com/farelkdhfi/payrecon), a separate service in Go and PostgreSQL |

**Status:** the PayRecon path is tested end to end in CI with a real PayRecon process and a fake Mayar server. It is switched off by default and does not handle live payments yet.

## Why a separate service

The direct path works while Mayar answers quickly. PayRecon covers what happens when it does not:

- A timeout does not mark an order as failed, because the invoice may exist. PayRecon searches for it.
- Every webhook is stored before it is processed, so none is lost without a trace.
- Open payments are checked in the background, not only while the customer has the page open.

## The flow with PayRecon

```mermaid
sequenceDiagram
    participant B as Browser
    participant D as DUONEAR
    participant P as PayRecon
    participant M as Mayar
    B->>D: POST /api/payments/create
    D->>P: POST /v1/payments (order ID = idempotency key)
    P->>M: Create invoice
    P-->>D: Payment link
    D-->>B: Payment link
    M->>P: Webhook
    P->>M: Read invoice status and amount
    P->>D: Signed payment.paid event
    D->>D: activate_paid_plan
    B->>D: GET /api/payments/{orderId}/status
```

DUONEAR keeps the users, prices, orders and premium activation. PayRecon never decides what a customer gets.

| Case | What happens |
|---|---|
| PayRecon does not answer | The same request is sent once more. After that the order stays `pending`, and the customer can ask for the link again |
| The invoice is not confirmed yet | The checkout shows a waiting state until a `payment.pending` event brings the link |
| The customer clicks twice | The open order is continued. The order ID as idempotency key prevents a second invoice |
| The same event arrives twice | `activate_paid_plan` locks the row and returns early when the order is already paid |
| An event has a wrong signature or is older than 5 minutes | It is refused with 401 before the database is used |
| The database is down | The event gets a 500 answer, and PayRecon sends it again |

The event route is `/api/webhooks/payrecon`. It has to stay under `/api/webhooks`, because `src/proxy.ts` sends other API requests without a session to the login page.

## Settings

All of them belong on the server and must not start with `NEXT_PUBLIC_`.

| Variable | Used for |
|---|---|
| `MAYAR_API_KEY`, `MAYAR_WEBHOOK_TOKEN`, `MAYAR_BASE_URL` | The direct path |
| `PAYMENT_BACKEND` | `payrecon` sends new orders to PayRecon |
| `PAYRECON_URL` | Base URL of PayRecon |
| `PAYRECON_API_KEY`, `PAYRECON_SIGNING_SECRET` | Printed by `payrecon create-client duonear https://<domain>/api/webhooks/payrecon` |

If PayRecon is selected and a setting is missing, no order is created.

## Switching over

1. Deploy PayRecon with a Mayar sandbox key, and test a preview deployment of DUONEAR against it.
2. Set the `PAYRECON_*` variables and `PAYMENT_BACKEND=payrecon` in production.
3. Change the webhook URL at Mayar to PayRecon. Orders from the direct path are still settled by the status route, but only while their customer has the checkout open. Check the remaining ones by hand.
4. To go back, remove `PAYMENT_BACKEND` and restore the webhook URL. Keep PayRecon running until its open orders are settled.

## Known limits

- Two requests at exactly the same moment can still create two orders. The checkout button is disabled while a request runs, but the database does not enforce it.
- An order whose request never reached PayRecon stays `pending`. It is ignored after `expires_at`.

## Tests

`src/tests/integration/payrecon.test.ts` runs the real routes, a local Supabase and PayRecon together. With local Supabase running and PayRecon checked out next to this repository:

```bash
./scripts/start-payrecon.sh ../payrecon /tmp/payrecon.env
set -a; source /tmp/payrecon.env; set +a
npm run test:integration -- src/tests/integration/payrecon.test.ts
```
