import {createSimulationMessageHandler} from './cooperative-simulation.js';
import {advanceRealtime,realtimeStepSeconds,canAdvanceRealtime,act,profileNativeWork,ENGINE_BUILD} from './engine.js?v=20261024-pacing43';

// One requested native slice only. No autonomous loop, clocks, saves or views.
self.onmessage=createSimulationMessageHandler({advanceRealtime,realtimeStepSeconds,canAdvanceRealtime,act,profileNativeWork,engineBuild:ENGINE_BUILD,postMessage:value=>self.postMessage(value)});

// Loading the module is preparation only; no state or simulation request is sent.
self.postMessage({kind:'ready',engineBuild:ENGINE_BUILD});
