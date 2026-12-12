import { Composition } from "remotion"
import { Ad } from "./Ad"
import { DURATION, FPS } from "./timeline"

export const Root = () => <Composition id="Ad" component={Ad} durationInFrames={Math.ceil(DURATION * FPS)} fps={FPS} width={1920} height={1080} />
