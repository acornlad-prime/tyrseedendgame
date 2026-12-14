import test from 'node:test';
import assert from 'node:assert/strict';
import {profileReadyState} from '../scripts/profile-ready-response.mjs';
import {loadCampaignCheckpoint,checkpointHash} from '../scripts/helpers/campaign-checkpoint-catalog.mjs';
test('ready-state headless profile is bounded, preserves input and labels browser evidence absent',()=>{
 const {state}=loadCampaignCheckpoint('living-native-body'),before=checkpointHash(state);
 assert.throws(()=>profileReadyState(state,{samples:11}),/bounded samples/);
 const report=profileReadyState(state,{samples:1});assert.equal(checkpointHash(state),before);
 assert.equal(report.view.samples,1);assert.equal(report.nativeQuarterStep.samples,1);
 assert.equal(report.browserInputAcknowledgementMeasured,false);assert.equal(report.browserSiteRenderMeasured,false);
 assert(report.view.medianMs>=0);assert(Object.keys(report.phases).length>0);
 assert.equal(report.nativeQuarterStep.advancedSamples+report.nativeQuarterStep.blockedSamples,1);
});
