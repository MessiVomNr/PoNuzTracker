import React from "react";
import { createRoot } from "react-dom/client";
import { act } from "react-dom/test-utils";
import useGenlockeConfirm from "./useGenlockeConfirm";

function Example({ onResult }) {
  const { askConfirm, confirmDialog } = useGenlockeConfirm();
  return <>
    <button onClick={async () => onResult(await askConfirm("Eine Familie ist gesperrt.", {
      title: "Pokémon-Familie gesperrt", confirmLabel: "Trotzdem auswählen"
    }))}>Öffnen</button>
    {confirmDialog}
  </>;
}

let root;
let container;
let showModal;
let close;
let dialogPrototype;

beforeEach(() => {
  global.IS_REACT_ACT_ENVIRONMENT = true;
  dialogPrototype = Object.getPrototypeOf(document.createElement("dialog"));
  showModal = dialogPrototype.showModal;
  close = dialogPrototype.close;
  dialogPrototype.showModal = function () { this.setAttribute("open", ""); };
  dialogPrototype.close = function () { this.removeAttribute("open"); };
  container = document.createElement("div");
  document.body.appendChild(container);
  root = createRoot(container);
});

afterEach(() => {
  act(() => root.unmount());
  container.remove();
  dialogPrototype.showModal = showModal;
  dialogPrototype.close = close;
  delete global.IS_REACT_ACT_ENVIRONMENT;
});

test("cancel and confirmation resolve the request without native window.confirm", async () => {
  const result = jest.fn();
  act(() => root.render(<Example onResult={result} />));
  act(() => container.querySelector("button").click());
  const opened = document.querySelector(".genlocke-confirm[open]");
  expect(opened.textContent).toContain("Pokémon-Familie gesperrt");
  await act(async () => opened.querySelector(".genlocke-confirm-cancel").click());
  expect(result).toHaveBeenLastCalledWith(false);
  expect(document.querySelector(".genlocke-confirm")).toBeNull();

  act(() => container.querySelector("button").click());
  await act(async () => document.querySelector(".genlocke-confirm-accept").click());
  expect(result).toHaveBeenLastCalledWith(true);
});
