import React from "react";
export interface VoiceCallClientAction { type: "memory"; kind: "fact" | "rule" | "name" | "preference"; text: string; }
export const VoiceCallModal: React.FC<any> = ({ open }) => open ? <div /> : null;
