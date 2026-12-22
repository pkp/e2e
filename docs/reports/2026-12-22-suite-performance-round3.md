# Suite performance, round 3, 2026-12-22

Model: claude-opus-5-6.

Goal, set by the maintainer: cut the OJS suite's test work (the summed
duration of its tests) by at least 30% without removing coverage, weakening
an assertion or adding a flake, and compare CI runs only between the same
CPU type.

**Outcome: OJS test work is down 28%, just short of the goal, and a CI
job's Playwright step is 32% shorter.** The parallel tests, nine tenths of
the work, are down 30%. OMP is down 27% (step 32%) and OPS 24% (step 30%).
Three whole runs of each app were green.

## What changed

| change | where | effect on test work |
|---|---|---|
| Shipped scripts and styles are sent with a lifetime, so the browser keeps them within a test | `shared/playwright/router.php` | −10% |
| PostgreSQL queries go in one round trip instead of three | same file | −10% |
| Chromium records source positions while it compiles, instead of parsing the 7.8 MB `js/build.js` a second time | `config-factory.js` launch flag | −5% |
| On CI the app reaches PostgreSQL through its socket, not through Docker's port proxy | `run-app.yml` | −6 to −7% |
| The page objects open a workflow over a list searched for that submission, not a page of thirty | `support/workflow-address.js` | −11% on four workflow files (Mac), not in the ladder below |
| The solo pass runs on four copies of the install at once | `bin/solo-pass.js`, `run-app.yml` | none; it shortens the job |

No test, assertion or wait was changed. The bare deep link is still what
U01, U05 and U24 open and assert on.

## The harness changes on one machine

27 OJS tests from eight files, a fresh install before every pass, the
conditions alternating (the second round backwards), 27 of 27 passing in
every pass. Each row adds one change to the row above. Three CI machines:

| | EPYC 7763 | EPYC 7763 | EPYC 9V74 |
|---|---|---|---|
| `main` | 539 s | 549 s | 457 s |
| + lifetime and one round trip | 431 s (−20%) | 450 s (−18%) | 378 s (−17%) |
| + source positions | 401 s (−26%) | 422 s (−23%) | 359 s (−21%) |
| + the container's own address | 377 s (−30%) | 393 s (−28%) | 334 s (−27%) |
| + the socket instead | 369 s (−32%) | 373 s (−32%) | 330 s (−28%) |

One query's round trip on those machines: 142, 141 and 104 µs through the
published port; 55, 55 and 34 µs through the socket.

An earlier ladder of the same shape separated the first two: the lifetime
took 9 to 11%, the single round trip another 9 to 12%.

## Whole runs

Three full runs of the branch (2026-12-22) against 16 green runs of `main`
from the days before. Every test is compared with its own mean on `main` on
the same CPU type, whatever shard it ran in: the new solo pass deals the
`@solo` tests to other shards than before, so a shard's total no longer
covers the same tests. Tests with no base on that CPU type are left out.

| test work | OJS | OMP | OPS |
|---|---|---|---|
| parallel tests | −30.4% | −29.7% | −27.5% |
| serial tests | −28.9% | −26.3% | −26.1% |
| `@solo` tests | +7.8% | +15.0% | +16.3% |
| **all** | **−28.2%** | **−27.1%** | **−23.7%** |
| the three runs, all tests | −27, −33, −26% | −28, −30, −21% | −17, −29, −25% |
| the Playwright step's time (same shard and CPU) | −32% | −32% | −30% |

The spread between runs of one commit is the CI machines': the same CPU
type differs by up to 20% on `main` too. Runs:
[51078907702](https://github.com/jardakotesovec/e2e-1/actions/runs/51078907702),
[51085392729](https://github.com/jardakotesovec/e2e-1/actions/runs/51085392729),
[51089220090](https://github.com/jardakotesovec/e2e-1/actions/runs/51089220090);
the version folders, green on the same harness:
[`ore`](https://github.com/jardakotesovec/e2e-1/actions/runs/51078917015),
[3.5](https://github.com/jardakotesovec/e2e-1/actions/runs/51078924977).

### Flakes

Two kinds in the three runs, each green on the retry:

- **U76 S13** (OJS, once): the known app fault of an Eidos page answering
  500 while another test saves a theme (ci-triage "OJS U76 S6 and S4"), with
  its `t_compile` line in the server log. `main` had it in 2 of the 16 runs.
- **U06 S10** (OMP once, OPS once): a race the faster page load made
  likelier, in the test on all three apps. "Skip ORCID verification" was
  pressed before the page's own request had answered, and the answer opens
  the first step again. Reproduced 6 of 6 with the answer held to the press;
  the tests now wait for the page's "Loaded", 24 of 24 under the same hold.
  The third run, with that fix, had no flake on any app.

## The solo pass

An `@solo` test needs an install to itself, not a machine. The pass was 5%
of the OJS work and 18% of a job's Playwright time, with three of four
workers idle. Four copies of the install now run it side by side, one test
at a time on each: 224 to 285 s before, 60 to 138 s after, plus 5 to 16 s
to make the copies. The longest job is held by one test, U01 S10, whose two
minutes are the time-out it tests. The `@solo` tests themselves take a
little longer each, since they now share the machine's cores.

## An even split

An app's jobs balanced each pass by recorded time, and still ended up to
two minutes apart. Two causes, both fixed after the runs above:

- The recorded times mixed fast and slow machines. The CPUs differ by up to
  1.5 times, and all the tests of one job share its machine, so a refresh
  from raw times would have weighed OJS's three app passes at 40, 49 and 45
  test-minutes that are 40, 41 and 39 on one CPU. `npm run shard-timings`
  now fits a factor per CPU and divides by it.
- Each pass was balanced alone, while the longest `@solo` test holds its
  job's solo pass. The job that has it now gets less of the app pass.

Judged by times the split was not made from (`main`'s 16 runs, per CPU),
the longest and the shortest job of an app are 8 s apart on OJS (47 before),
8 s on OMP (40) and 18 s on OPS (97). The run
[51107205361](https://github.com/jardakotesovec/e2e-1/actions/runs/51107205361)
was green on all nine jobs, without a flake on any.

## Tried, not worth it

- PostgreSQL with `fsync`, `synchronous_commit`, `full_page_writes` and its
  JIT off: under 1%, within the noise.
- `--blink-settings=v8CacheOptions=3`, a larger
  `opcache.interned_strings_buffer`, `--no-turbofan`, `--no-maglev`,
  `--disable-gpu`: nothing.
- OPcache without timestamp checks or with file override: nothing.
- `opcache.preload` of the framework's classes: nothing; preloading the
  app's own classes breaks it (`PKP_LIB_PATH` is undefined).
- Seeding a context (2 s each on CI, 598 in a run) is about 80% app code
  (`ContextFactory`, `installSettings`): nothing safe to trim.

Left alone on purpose: the 500 ms sleeps that wait out an app timer
(`IdentifiersPages`, `LanguagesPages`). U01 S10 leaves pages open past the
one-minute Confirm Access window, the shortest the app allows; its two
minutes on OJS and OPS became OMP's 65 seconds after these runs.

## What is left

From the profile of a whole OJS run (668 tests, 16,858 s) before the
changes: page loads were 42% of the time, waits on assertions 22%, seeding
16%. The dashboard's list request (`_submissions/assigned`, 430 ms on
average on CI behind an opened workflow) is slow for users too: it is app
work, not the suite's.
