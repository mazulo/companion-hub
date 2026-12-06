import { type ClassValue, clsx } from "clsx";

/** Joins conditional class names. */
export const cn = (...inputs: ClassValue[]) => clsx(inputs);
