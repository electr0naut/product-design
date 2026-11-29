# FXL-27: BLOCKED for a human

## FXL-27 · gatekeeper (t_18a11514) is blocked (transient)

Reason: gates exited 1 without a usable report: ss/gates.py", line 412, in <module> raise SystemExit(main()) ~~~~^^ File "/srv/lab/agent-harness/src/harness/gates.py", line 397, in main acs = [c["id"] for c in readiness["acceptance_criteria"]] ~^^^^^^ TypeError: string indices must be integers, not 'str'

Head: the gates have not run on this ticket.

Host records for this load: gates x0, review x0, approval x0.

Fix passes: no fix pass
