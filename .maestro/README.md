# Maestro flows

Flows run on an Android emulator in test-hub's weekly `mobile-device` job, and on a phone with `maestro test .maestro`. Each flow name starts with its card ID (`tests/catalog/MLK-MOB-0xx.md`).

| Flow | Card | Touches an account |
| --- | --- | --- |
| `MLK-MOB-018-guest-setup.yaml` | MLK-MOB-018 | no: guest, data stays on the phone |
| `MLK-MOB-019-quick-practice.yaml` | MLK-MOB-019 | no: guest, opens screens only |

Every flow starts from a fresh install (`clearState`), continues as a guest and switches the app to Turkish when the phone is in English. Only flows that need no account and write nothing to Supabase belong here; the CI build points Supabase to a placeholder address.
