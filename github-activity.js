#!/usr/bin/env node
"use strict";

const https = require("https");

function usage(){
    console.error("Usage: github-activity <username>");
}

function capitalise(text) {
    if (!text || typeof text !== "string") return stringify(text ?? "");
    return text[0].toUpperCase() + text.slice(1);
}

/**
 * Makes an HTTPS GET request and returns parsed JSON
 */
function requestJson(url) {
  return new Promise((resolve, reject) => {
    const req = https.request(
      url,
      {
        method: "GET",
        headers: {
          "User-Agent": "github-activity-cli",
          "Accept": "application/vnd.github+json",
        },
      },
      (res) => {
        let data = "";

        res.on("data", chunk => (data += chunk));
        res.on("end", () => {
          const status = res.statusCode;

          if (status === 404) {
            reject(new Error("User not found"));
            return;
          }

          if (status !== 200) {
            reject(new Error(`GitHub API error (${status})`));
            return;
          }

          try {
            resolve(JSON.parse(data));
          } catch {
            reject(new Error("Invalid JSON response"));
          }
        });
      }
    );

    req.on("error", err => reject(err));
    req.end();
  });
}

/**
 * Converts GitHub events into readable lines
 */
function formatEvent(event) {
  const type = event.type;
  const repo = event.repo?.name ?? "unknown repo";
  const payload = event.payload ?? {};

  if (type === "PushEvent") {
    return `- Pushed ${payload.size ?? "some"} commits to ${repo}`;
  }

  if (type === "IssuesEvent") {
    return `- ${capitalize(payload.action)} an issue in ${repo}`;
  }

  if (type === "WatchEvent") {
    return `- Starred ${repo}`;
  }

  return `- ${type} on ${repo}`;
}

/**
 * Program entry point
 */
async function main() {
  const username = process.argv[2];

  if (!username) {
    usage();
    process.exit(1);
  }

  const url = `https://api.github.com/users/${username}/events/public`;
  const events = await requestJson(url);

  events.slice(0, 15).forEach(event => {
    console.log(formatEvent(event));
  });
}

main().catch(err => {
  console.error("Error:", err.message);
  process.exit(1);
});