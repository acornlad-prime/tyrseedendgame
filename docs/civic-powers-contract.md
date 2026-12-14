# Civic powers, access and shared assets

Scope: A6, B7, B8, B9 and B11. This module owns bounded, prospective charters,
internal delegated remits, access rules and references to paid native assets.
It creates no population, terrain, food production, force or independent treasury.

## Integration and conservation

1. Initialize `s.civicPowers = createCivicPowers(s)`.
2. Run `civicPowersDecisionReason(s, action, payload, campaignApi)` before every
   native command, and recheck the same relevant guard before delayed destructive
   completion. Set `campaignApi.civicPowersGuards = true` only when installed.
3. Route `civic-powers-*` to `civicPowersAction`. Its typed adapters use
   `api.command`; final native quotes, owners and payment routines remain final.
   `api.authorityReason`, `api.home` and `api.institutionResidentProject` preserve
   the established campaign callback conventions. Institution projects reuse the
   shared `institutionsActionQuote` contract (commit 092c200).
4. Add `civicPowersServiceDemand` to native local service demand. In the native
   opening-reserve allocator call `civicPowersFunding(s, site, forecast, api,
   remainingRate, dt)`, reserve/debit each returned rate once, and retain the rows
   in `forecast.civicPowersFunding`. The quote protects the exact local reserve.
5. After native agreement, institution, regional, government and force updates,
   call `civicPowersTick`. It consumes allocated rates without debiting again.
   A missing forecast field means no paid upkeep. A direct-debit standalone path
   exists only with explicit `api.civicPowersStandaloneFunding === true` for unit
   tests. Never enable it in the engine. Repeating an already consumed time does
   not replay funding or resistance effects.
6. Apply `civicPowersEffects(s, site).gatherMultiplier` once to native gathering.
   This is a productive-capital restriction, not a bonus. It only operates beside
   a maintained civic/scientific institution and its actual paid operating native
   shared asset. No output is credited here. No attention or freight capacity is
   manufactured by central coordination.
7. Call `civicPowersAccessReason` for actor/place/purpose-specific route steps.
   Native transport, observation, combat and passenger-consent checks still run.
   A public gate is not a global access treaty. Escort requires a real maintained
   local scientific or transport institution. Resident privacy and the protected
   way out cannot be revoked by changing a zone mode.
8. Restore native governance, institutions, regional development, forces,
   settlement, Hunger Sovereignty, human agendas and story first; then restore
   civic powers. `restoreCivicPowers(undefined,s)` creates only an empty current-
   time prospective record. Current saves require full strict state. It never
   reconstructs old votes, trust, contributions or inspections.

## Permission precedence

Permissions intersect. Existing human safeguards and story promises take
precedence; charter rules can only narrow them. Physical routes, authority,
population consent and project-owner checks remain binding. Opening, replacing
or withdrawing a charter never withdraws a human contract, story promise, native
access agreement, collective settlement, project title or daughter authority.
Government/feeding changes suspend new delegation and funded effects, while old
protective restrictions remain until explicitly withdrawn. Another authority
inheriting a site does not inherit its predecessor’s spending permission.

## Staged new civic access

`civicPowersRequestAccess(s,actorId,api)` does not create a treaty. It returns
`{status,broad,siteIds,reason}`; status is existing, earned, provisional or blocked.
An optional `api.siteId` limits the request to one exact discovered current site.
An existing native access agreement returns existing unchanged, preserving saved
rights. Otherwise named provisional records permit only service-foothold,
local-works and inspection through `civicPowersProvisionalAccess`. No population
movement, force, ark, daughter control, industrial appropriation or destructive
land use is included. A valid, paid and currently cooperating native human
contract can return earned; the normal agreement owner alone creates broader
rights. Prior deaths, fear and custody are never rewritten as trust.

## Real powers and limits

Six delegated bodies reuse existing residents, observers, transport anatomy,
formations or independent daughters. Their 40–500 biomass cycle budgets are
permission ceilings, never extra cash or escrow. Native commands debit the
actual current owners. Each body has one priority per 120-second cycle, except
the unified coordination chamber’s two supply-priority orders. Failed native
commands use neither budget nor delegated capacity. Read-only views never run
commands. Daughter votes express actual mandates, grievance, ongoing commitments
and compacts. A majority cannot spend a paying dissenter’s reserves.

Sixteen strategy/government bargains require the actually completed native
strategy and government. They bind protective footprints, bounded native quotas
and extraction shares, keep named exit districts, and charge real local setup
and upkeep. Dominion additionally needs existing supplied formations; unpaid
protection increases the existing occupation resistance, and an actual supplied
native defensive operation is required for protection to reduce it. These
changes never add trust, erase fear, create forgiveness or move residents.

## Joint ownership

Joint construction supports the actual governance, institution and regional
owners. Each dispatch must return a newly paid native receipt. Capital shares
are computed from both native contribution ledgers, never a second payment.
The native asset supplies all output and pays all ongoing operating costs.
Both named owners retain inspection and withdrawal rights; contribution shares
convey no population, military, anatomical or treasury command. Changing a civic
charter does not end those independent native contracts. Explicit joint
withdrawal dispatches the native termination/cancellation, which alone refunds
unspent construction to its original sources and accounts for spent losses.
Completed assets cease operation under the native owner’s termination semantics;
no refund is invented for already consumed construction. Earlier shares remain
historical records. Loss of the relevant native agreement, power or native asset
operation is exposed as an operating blocker, never silently replaced with a
new owner or a new asset.

## Verification status

Module-focused tests cover conservation, native project receipts and withdrawal,
access/exit intersection, bounded delegation, owner dissent, resistance without
trust, government change, missing/replayed funding, strict current restoration,
prospective old-state migration and scoped provisional access. These prepared
fixtures are not earned campaign, engine-integration, browser or release proof.

## UI and protected-exit adapters

`civicPowersActionQuote(s,action,payload,api)` is a pure quote with ok, reason,
cost/playerCost, partnerCost, totalCost, original action/payload, typed native
operation/payload and actual participant votes. `civicPowersView` includes quoted
selected.exits and selected.institutionOptions; each institution has fully scoped
quoted priority payloads; each charter zone and joint withdrawal has a quote.
The UI must dispatch those exact payloads and never infer additional authority.

`civicPowersProtectedExit(s,actorId,fromId,toId)` is a pure boolean permission
adapter for the native population-route owner. It requires an active paid
Dominion protection charter, the exact original civic ID and occupation epoch,
unchanged current source owner, a real supplied local garrison, the named
reciprocal receiver under the same independent civic authority, no daughter
control, and functioning maintained charter authority. The source owner may be
null or differ from the former civic ID: the occupation's previousOwner must
match actorId exactly. It moves no one and pays no transport. Native route owners
must still require a real funded voluntary journey, unreserved source people,
destination capacity and exact census/manifest movement. Until that owner uses
the adapter, the named exit is only a protected physical corridor.

Current focused result: 25 module tests pass. The module, Human agendas, native
institution quotes and living-Earth story files pass together (123 tests). Source
syntax and diff whitespace checks pass. The older governance fixtures stop at
the microscopic-opening delegation guard; native engine/route integration and
browser checks remain separate.

`view.selected.controls` flattens the concrete current-place options to
`{action,payload,label,quote}`. Each quote retains the public pure quote shape;
no UI callback or inferred permission is needed. Defaults use a 250-biomass
permission ceiling and 40-biomass existing military support, both still charged
only by the native priority. The dedicated quote export supports deliberate
alternative-budget previews through the engine's complete campaign API.

A daughter transit compact and a native joint-asset agreement are distinct
contracts. Ending the compact suspends the charter and new delegated priorities;
it does not end the separately signed joint asset. Its continuing operation is
judged against that native agreement and its original living owner until the
native agreement is withdrawn, breached, expired or lost. The presentation never
claims that ending one contract terminated the other.

Quotes name sourceId, partnerId and partnerSourceId (null means the civic
treasury), including both initial inspection fees and independent council costs.
The displayed names must resolve these actual native owners, not the selection.

`civicPowersAccessExtensionReason(s,actorId,siteId)` certifies only a currently
paid, independently inspected and cooperating human contract at the exact new
site. The native `agreement-extend` owner retains its existing terms, charges its
ordinary administration fee and appends only that certified site. When
RequestAccess receives api.siteId outside an existing agreement, that site must
qualify separately; actor-level existing status never promotes the new region.
The optional `api.governanceAccessExtensionQuote(s,payload)` adds fully quoted
native controls for the current uncovered civic place: zero-material
`agreement-request-entry` asks only for prospective local service and inspection
entry, while paid `agreement-extend` appends broader rights only after that exact
place earns them. The request control passes `requestOnly: true` to the quote;
the extension passes `requestOnly: false`. Neither changes the earlier sites or
the agreement’s existing terms.

Continuing institutional utilities may use exact provisional local-works permission,
as their native institution owner permits. Larger governance-owned shared assets
require full current territorial access at their exact location; another region’s
agreement or a provisional service foothold is insufficient. These checks suspend
operating presentation without deleting native title or historical contributions.
