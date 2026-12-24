"use client";

import dynamic from "next/dynamic";

const EthiopiaMap = dynamic(() => import("./EthiopiaMap"), {
  ssr: false,
});

export default EthiopiaMap;
