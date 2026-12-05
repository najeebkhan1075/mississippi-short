import React from "react";
import { Composition } from "remotion";
import { MississippiShort, MISSISSIPPI_FRAMES } from "./videos/mississippi/Bridge";

export const RemotionRoot: React.FC = () => (
  <>
    <Composition id="MississippiShort" component={MississippiShort} durationInFrames={MISSISSIPPI_FRAMES} fps={30} width={1080} height={1920} />
  </>
);
