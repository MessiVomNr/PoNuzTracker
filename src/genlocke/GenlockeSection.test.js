import React from "react";
import { createRoot } from "react-dom/client";
import { act } from "react-dom/test-utils";
import GenlockeSection from "./GenlockeSection";

let container;
let root;

beforeEach(() => {
  localStorage.clear();
  global.IS_REACT_ACT_ENVIRONMENT = true;
  container = document.createElement("div");
  document.body.appendChild(container);
  root = createRoot(container);
});

afterEach(() => {
  act(() => root.unmount());
  container.remove();
  localStorage.clear();
  delete global.IS_REACT_ACT_ENVIRONMENT;
});

test("folding hides the content without replacing its input", () => {
  act(() => root.render(
    <GenlockeSection id="wheel" title="Starter-Glücksrad">
      <input defaultValue="Glumanda" />
    </GenlockeSection>
  ));
  const button = container.querySelector("button");
  const content = document.getElementById(button.getAttribute("aria-controls"));
  const input = content.querySelector("input");
  expect(content.hidden).toBe(true);
  act(() => button.click());
  expect(button.getAttribute("aria-expanded")).toBe("true");
  input.value = "Bisasam";
  act(() => button.click());
  expect(content.hidden).toBe(true);
  act(() => button.click());
  expect(content.querySelector("input")).toBe(input);
  expect(input.value).toBe("Bisasam");
});

test("each panel restores its own saved visibility", () => {
  localStorage.setItem("genlocke-ui-section-v1:starter", "true");
  act(() => root.render(
    <>
      <GenlockeSection id="starter" title="Starter" />
      <GenlockeSection id="reward" title="Belohnung" />
    </>
  ));
  const [starter, reward] = container.querySelectorAll("button");
  expect(starter.getAttribute("aria-expanded")).toBe("true");
  expect(reward.getAttribute("aria-expanded")).toBe("false");
  act(() => reward.click());
  expect(localStorage.getItem("genlocke-ui-section-v1:reward")).toBe("true");
  expect(starter.getAttribute("aria-expanded")).toBe("true");
});
