import {role} from './workshop.js';

const variants = [
 ['security', /secur|audit|scan|sast|dast|snyk|trivy/],
 ['deploy', /deploy|roll[\s_-]*out|promote|ship/],
 ['publish', /publish|upload/],
 ['test', /test|spec|verify|validation|pytest|junit|check|coverage|lint|e2e/],
 ['package', /packag|bundle/],
 ['build', /build|compil|assembl/],
 ['release', /(?:^|[^a-z0-9])release(?:$|[^a-z0-9])/],
];

export function machineVariant(job) {
 for(const field of [job.name,job.stage]){
  const match=variants.find(([,pattern])=>pattern.test(String(field).toLowerCase()));
  if(match)return match[0];
 }
 return {forge:'build',lab:'test',launch:'deploy',pump:'generic'}[role(job)];
}

// Each binding acts on the pivot's parent axes from the exported rest pose.
export const machineMotion = {
 build: ['PIVOT_RAM','position','y','stroke_m',-1,3],
 test: ['PIVOT_SAMPLE_TRAY','rotation','y','travel_angle_degrees',1,1.3],
 security: ['PIVOT_SCAN','position','x','stroke_m',-1,2.4],
 package: ['PIVOT_TAPE_ROLL','position','x','stroke_m',1,2.1],
 publish: ['PIVOT_DIVERTER','rotation','z','travel_angle_degrees',1,1.6],
 deploy: ['PIVOT_DISPATCH_LIFT','position','y','stroke_m',1,2],
 release: ['PIVOT_RELEASE_PRIME','position','y','stroke_m',1,2.8],
 generic: ['PIVOT_FLOW_ROTOR','rotation','z','angle_max_deg',1,4],
};
