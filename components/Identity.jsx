"use client";
import { mayAdvise } from "@/lib/roles";
import { createContext, useContext } from "react";
export const Identity = createContext(null);
export const useStaff = () => useContext(Identity);
export const useAdvisor = () => mayAdvise(useStaff()?.role);
