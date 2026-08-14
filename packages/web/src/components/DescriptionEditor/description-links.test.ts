import {
  extractDescriptionReferences,
  parseDescriptionReference,
  prepareDescriptionHtml,
} from "@web/components/DescriptionEditor/description-links";
import { describe, expect, it } from "bun:test";

describe("description links", () => {
  it("parses Todoist task links", () => {
    expect(
      parseDescriptionReference(
        "https://app.todoist.com/app/task/6hGPQ5vWC2fPfcpX",
      ),
    ).toEqual({
      href: "https://app.todoist.com/app/task/6hGPQ5vWC2fPfcpX",
      id: "6hGPQ5vWC2fPfcpX",
      kind: "todoist-task",
    });
  });

  it.each([
    {
      href: "https://github.com/KeepSoftwareSimple/compass-calendar/issues/217",
      expected: {
        href: "https://github.com/KeepSoftwareSimple/compass-calendar/issues/217",
        id: "217",
        kind: "github-issue",
        owner: "KeepSoftwareSimple",
        repository: "compass-calendar",
      },
    },
    {
      href: "https://github.com/KeepSoftwareSimple/compass-calendar/pull/42/files",
      expected: {
        href: "https://github.com/KeepSoftwareSimple/compass-calendar/pull/42/files",
        id: "42",
        kind: "github-pull-request",
        owner: "KeepSoftwareSimple",
        repository: "compass-calendar",
      },
    },
  ])("parses GitHub issue and pull request links", ({ href, expected }) => {
    expect(parseDescriptionReference(href)).toEqual(expected);
  });

  it.each([
    "https://app.todoist.com.evil.example/app/task/6hGPQ5vWC2fPfcpX",
    "https://github.com/KeepSoftwareSimple/compass-calendar",
    "https://github.com/KeepSoftwareSimple/compass-calendar/issues/not-a-number",
    "javascript:alert(1)",
  ])("does not special-case unsupported or deceptive links", (href) => {
    expect(parseDescriptionReference(href)).toBeNull();
  });

  it("detects plain links while preserving punctuation around them", () => {
    const html = prepareDescriptionHtml(
      "<p>Open (https://example.com/docs), then continue.</p>",
    );
    const container = document.createElement("div");
    container.innerHTML = html;

    const link = container.querySelector("a");
    expect(link?.href).toBe("https://example.com/docs");
    expect(container.textContent).toBe(
      "Open (https://example.com/docs), then continue.",
    );
  });

  it("extracts recognized references once from plain text and existing anchors", () => {
    const todoist = "https://app.todoist.com/app/task/6hGPQ5vWC2fPfcpX";
    const github =
      "https://github.com/KeepSoftwareSimple/compass-calendar/issues/217";
    const html = prepareDescriptionHtml(
      `<p>${todoist}</p><p><a href="${todoist}">same task</a> and ${github}</p>`,
    );

    expect(extractDescriptionReferences(html)).toEqual([
      {
        href: todoist,
        id: "6hGPQ5vWC2fPfcpX",
        kind: "todoist-task",
      },
      {
        href: github,
        id: "217",
        kind: "github-issue",
        owner: "KeepSoftwareSimple",
        repository: "compass-calendar",
      },
    ]);
  });
});
