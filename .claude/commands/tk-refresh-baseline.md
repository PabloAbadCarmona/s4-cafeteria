---
description: Bring the baseline documents — architecture, project context, conventions, Definition of Ready — back in line with code that has moved past them, on a repository already bootstrapped, greenfield or existing. Proposes each change per statement with the code it was read from, leaves what still holds untouched, reports a statement an accepted decision backs instead of editing it, writes only on your yes, and opens a pull request. Never writes code, ADRs or specs.
disable-model-invocation: true
---

<!-- tk-harness:stub delivery -->

**Run this only when the developer invoked it by name.** Never start it on
your own, and never from inside another command — each command is its own
session, started by the person it answers to.

Fetch your operating instructions and follow them completely:

```bash
tk-harness prompt command-refresh-baseline
```

**If it exits non-zero, STOP and say so.** Do not improvise, and do not
reconstruct from memory what you think this does. A plausible reconstruction is
worse than nothing, because it is indistinguishable from the real thing.

The ordering, the gates and the stop conditions in those instructions are the
substance of this command. Follow them as written.
