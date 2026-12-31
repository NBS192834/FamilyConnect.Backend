const { execSync } = require("node:child_process");

const branch = process.env.VERCEL_GIT_COMMIT_REF?.trim();

const branchProfiles = {
  master: "prod",
  preview: "staging",
};

let profile;

if (branch) {
  profile = branchProfiles[branch] ?? "dev";
} else {
  if (process.env.VERCEL === "1") {
    throw new Error(
      "VERCEL_GIT_COMMIT_REF is missing. Enable Vercel System Environment Variables.",
    );
  }

  const localProfile = process.env.APP_ENV?.trim().toLowerCase();

  const localProfiles = {
    development: "dev",
    staging: "staging",
    production: "prod",
  };

  profile = localProfiles[localProfile];

  if (!profile) {
    throw new Error(
      "Set APP_ENV to development, staging, or production for local builds.",
    );
  }
}

console.log("[FamilyConnect build selection]", {
  branch: branch || "local",
  profile,
  outputDirectory: `dist/${profile}`,
});

execSync(`npm run build:${profile}`, {
  stdio: "inherit",
});
