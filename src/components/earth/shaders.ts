/*
 * Earth is lit by one directional sun. Everything is computed in world space so the sun stays
 * fixed while the planet turns underneath it.
 *
 * Texture channels — clouds map is packed: R = bump, G = roughness (low on water), B = clouds.
 */

const sharedVertex = /* glsl */ `
  varying vec2 vUv;
  varying vec3 vNormal;
  varying vec3 vWorldPos;

  void main() {
    vUv = uv;
    vNormal = normalize(mat3(modelMatrix) * normal);
    vec4 world = modelMatrix * vec4(position, 1.0);
    vWorldPos = world.xyz;
    gl_Position = projectionMatrix * viewMatrix * world;
  }
`

export const earthVertex = sharedVertex

export const earthFragment = /* glsl */ `
  uniform sampler2D uDay;
  uniform sampler2D uNight;
  uniform sampler2D uPacked;
  uniform vec3 uSunDir;
  uniform float uCloudShift;

  varying vec2 vUv;
  varying vec3 vNormal;
  varying vec3 vWorldPos;

  void main() {
    vec3 N = normalize(vNormal);
    vec3 V = normalize(cameraPosition - vWorldPos);
    vec3 L = normalize(uSunDir);
    float NdotL = dot(N, L);

    // Soft terminator: day fades into night over a band, not a hard line.
    float dayMix = smoothstep(-0.2, 0.3, NdotL);

    vec3 day = texture2D(uDay, vUv).rgb;
    vec3 night = texture2D(uNight, vUv).rgb;
    float roughness = texture2D(uPacked, vUv).g;
    // Clouds drift independently of the ground.
    float clouds = smoothstep(0.2, 1.0, texture2D(uPacked, vUv + vec2(uCloudShift, 0.0)).b);

    float diffuse = max(NdotL, 0.0);
    vec3 lit = day * (0.04 + 1.2 * diffuse);
    lit = mix(lit, vec3(0.06 + 1.05 * diffuse), clouds * 0.85);

    // Sun glint on open water.
    vec3 H = normalize(L + V);
    float glint = pow(max(dot(N, H), 0.0), 60.0) * (1.0 - roughness) * (1.0 - clouds);
    lit += vec3(1.0, 0.88, 0.7) * glint * 0.7;

    // City lights, warm, dimmed under cloud.
    vec3 lights = night * vec3(1.0, 0.76, 0.48) * 2.2 * (1.0 - clouds * 0.9);
    // Faint earthshine so continents stay readable on the night side.
    lights += day * vec3(0.5, 0.65, 1.0) * 0.035;

    vec3 color = mix(lights, lit, dayMix);

    // Atmosphere scattering on the disc: blue on the day side, amber at the terminator.
    float fresnel = pow(1.0 - max(dot(N, V), 0.0), 4.0);
    vec3 twilight = vec3(1.0, 0.55, 0.3);
    vec3 sky = vec3(0.3, 0.58, 1.0);
    // Amber only in a narrow band around the terminator, blue everywhere else on the day side.
    float dusk = 1.0 - smoothstep(0.0, 0.18, abs(NdotL - 0.02));
    vec3 atmosphere = mix(sky, twilight, dusk);
    color += atmosphere * fresnel * smoothstep(-0.12, 0.35, NdotL) * 0.75;

    gl_FragColor = vec4(color, 1.0);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`

export const atmosphereVertex = sharedVertex

export const atmosphereFragment = /* glsl */ `
  uniform vec3 uSunDir;
  uniform float uThickness;

  varying vec3 vNormal;
  varying vec3 vWorldPos;

  void main() {
    // Rendered on the back faces of a slightly larger shell: rim is 0 at the shell's outer edge
    // and grows toward the planet's limb, giving a halo that fades out into space.
    vec3 N = normalize(vNormal);
    vec3 V = normalize(cameraPosition - vWorldPos);
    float rim = clamp(-dot(N, V) / uThickness, 0.0, 1.0);
    float halo = pow(rim, 2.2);

    float NdotL = dot(N, normalize(uSunDir));
    float lit = smoothstep(-0.3, 0.35, NdotL);
    float dusk = 1.0 - smoothstep(0.0, 0.25, abs(NdotL - 0.02));
    // A hint of warmth at the terminator; stronger reads as a red outline on the night side.
    vec3 color = mix(vec3(0.36, 0.62, 1.0), vec3(1.0, 0.62, 0.38), dusk * 0.35);

    gl_FragColor = vec4(color * halo * lit * 1.4, 1.0);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`
