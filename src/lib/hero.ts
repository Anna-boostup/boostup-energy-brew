import { FLAVORS, DEFAULT_FLAVOR } from "@/lib/products";

/** Change this one id to feature a different flavour in the hero. */
export const HERO_FLAVOR_ID: string = DEFAULT_FLAVOR.id;

export const HERO_FLAVOR = FLAVORS.find((f) => f.id === HERO_FLAVOR_ID) ?? DEFAULT_FLAVOR;
