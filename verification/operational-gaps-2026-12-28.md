# Operational gaps: 28-day native evidence

The 28 December reliability readback covers Madrid windows starting 05:00 from December 1 to 28 inclusive: 21 verified closes, 18 before 06:00, three consecutive verified windows. Seven windows lack a matching attempt in that ledger: December 1–3, 18–19, 24–25. The 1–3 dates precede the first native ledger evidence in this range; never fill them with inferred runs or older ABCM data.

The owner’s existing combined Sites supervision schedule was consulted read-only. Its 25 newest recorded runs show:
- December 25: all six scheduled slots are marked `no_update`, each completed in under two seconds; Brange has no corresponding durable daily attempt.
- December 24: the three latest exposed slots are likewise `no_update`; earlier slots were outside the returned history page.
- December 26–28: the exposed slots were marked completed, with durable Brange closes recovered from D1 evidence. The 26 December close was after 06:00; 27 and 28 were before 06:00.

This narrows the gap on 25 December to a missing recorded native attempt despite scheduled-task records. It does **not** establish quota exhaustion, a provider fault, a scheduler defect, or a deliberate holiday pause. The records do not prove that the updater was called. The oldest 18–19 December runs were not returned by the capped history read.

The existing 05:00 / eligible 06:00 recovery and source protections remain unchanged. A valid unchanged daily attempt should close the operational window without minting a new edition; the separate gold-specific new-edition streak has its own rules. Future investigations should pair each expected window with scheduler-run evidence and its durable native attempt, rather than assuming a `completed` outer automation means both projects closed. Do not retry old days, create fabricated snapshots, or infer missing values.

The next normal closure will be read back separately after the scheduled window. This is a read-only follow-up, not a second updater or a change to the original schedule.
