"use client";
import { createContext, useContext } from "react";
export const Identity = createContext(null);
export const useLogin = () => useContext(Identity);
