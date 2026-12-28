import type * as React from "react";
import type { Action } from "./Types";
import { allowsTrainingShortcut } from "../training-shortcut";

const defaultKeyMapping : { [key: string]: string } = {
    "I": "R",
    "K": "R'",
    "W": "B",
    "O": "B'",
    "S": "D",
    "L": "D'",
    "D": "L",
    "E": "L'",
    "J": "U",
    "F": "U'",
    "H": "F",
    "G": "F'",
    ";": "y",
    "A": "y'",
    "U": "r",
    "R": "l'",
    "M": "r'",
    "V": "l",
    "T": "x",
    "Y": "x",
    "N": "x'",
    "B": "x'",
    ".": "M'",
    "X": "M'",
    "5": "M",
    "6": "M",
    "P": "z",
    "Q": "z'",
    "Z": "d",
    "C": "u'",
    ",": "u",
    "/": "d'",
    "ENTER": "#enter",
    " ": "#space",
    "ARROWLEFT": "#left",
    "ARROWRIGHT": "#right"
  }


const lseKeyMapping : { [key: string]: string } = {
    "I": "M'",
    "E": "M'",
    "K": "M",
    "D": "M",
    "J": "U",
    "F": "U'",
    "S": "E'",
    "L": "E",
    "ENTER": "#enter",
    " ": "#space",
    "ARROWLEFT": "#left",
    "ARROWRIGHT": "#right"
};


export abstract class KeyMapping {
    protected abstract readonly bindings: Readonly<Record<string, string>>;

    handle(event: KeyboardEvent, dispatch: React.Dispatch<Action>): boolean {
        const key = event.key.toUpperCase();
        if (!Object.hasOwn(this.bindings, key) || !allowsTrainingShortcut(event)) return false;
        const content = this.bindings[key];
        if (content.startsWith("#")) {
            event.preventDefault();
            if (event.repeat) return false;
        }
        dispatch({ type: "key", content });
        return true;
    }
}

export class DefaultKeyMapping extends KeyMapping {
    protected readonly bindings = defaultKeyMapping;
}

export class LSEKeyMapping extends KeyMapping {
    protected readonly bindings = lseKeyMapping;
}
