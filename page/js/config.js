/** The repo Upptime writes its history and outage issues to. */
export const REPO = 'SubTeach-LLC/status';
export const BRANCH = 'main';

/** What each service covers, shown under its name. Keyed by the slugs in .upptimerc.yml. */
export const DESCRIPTIONS = {
  website: 'Whether mysubteach.com loads in a browser.',
  app: 'Whether the SubTeach app server answers. Signing in, posting absences and picking up jobs all go through it.',
};
