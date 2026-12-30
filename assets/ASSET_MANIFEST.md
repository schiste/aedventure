# Asset Manifest

The target app must only bundle assets that are compatible with the intended
open-source distribution.

## Required Fields

Every target-app asset must be recorded with:

| Field | Required | Notes |
|---|---:|---|
| Asset ID | yes | Stable identifier used by code/config. |
| File path | yes | Repository path. |
| Source URL | yes | Original source or project-owned marker. |
| Author | yes | Individual, project, or organization. |
| License | yes | SPDX identifier where possible. |
| Attribution text | if required | Exact text required by the license. |
| Redistribution allowed | yes | Must be `yes` for bundled assets. |
| Commercial use allowed | yes | Must match product needs. |
| Modified | yes | Record whether derivative work was created. |
| Notes | optional | Any extra restrictions or context. |
