'use client';

// Port of roux-trainers src/components/CubeSim.tsx (three.js virtual cube).
// Faithful to upstream; surgical changes only:
//  1) 'use client' (Next).
//  2) OrbitControls imported from the installed three (0.183) examples bundle
//     instead of the vendored 0.125 copy.
//  3) engine imports repointed to @/lib/roux/*.
//  4) Drag-orbit enabled on all viewports (upstream gated it to >= sm via MUI
//     useMediaQuery; touch-action:none keeps page scroll working off-canvas).
//  5) chroma-js hint-color mix -> inline lrgb mix (no new dep, matches chroma's
//     default 'lrgb' mode).
import { useTrainingHost } from '@/lib/training-host';
import React, { useEffect } from 'react'

import { FaceletCubeT, Face } from '@/lib/roux/Defs';
import * as THREE from 'three';
import { arrayEqual } from '@/lib/roux/Math';
import { allowsTrainingShortcut } from '@/lib/training-shortcut';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';

type Config = {
    cube: FaceletCubeT, width: number, height: number, colorScheme: Array<string>, facesToReveal: Face[],
    theme: string,
    hintDistance?: number,
    obscureNonLR? : boolean,
    obscureStickerWidth?: string,
    obscureCornerMask?: boolean
}
let { Vector3 } = THREE

// lrgb mix of two #rrggbb colors (chroma.mix default mode). Falls back to the
// base color if either input isn't parseable.
function parseHex(c: string): [number, number, number] | null {
    let m = /^#?([0-9a-fA-F]{6})$/.exec(c.trim())
    if (m) {
        let n = parseInt(m[1], 16)
        return [(n >> 16) & 255, (n >> 8) & 255, n & 255]
    }
    let m3 = /^#?([0-9a-fA-F]{3})$/.exec(c.trim())
    if (m3) {
        let s = m3[1]
        return [parseInt(s[0] + s[0], 16), parseInt(s[1] + s[1], 16), parseInt(s[2] + s[2], 16)]
    }
    return null
}
function mixHexLrgb(a: string, b: string, t: number): string {
    let ca = parseHex(a), cb = parseHex(b)
    if (!ca || !cb) return a
    let ch = (i: number) => Math.round(Math.sqrt((1 - t) * ca![i] * ca![i] + t * cb![i] * cb![i]))
    let toHex = (v: number) => Math.max(0, Math.min(255, v)).toString(16).padStart(2, '0')
    return '#' + toHex(ch(0)) + toHex(ch(1)) + toHex(ch(2))
}

/*
How to propagate control of keypress ..? maybe not here, in the app.

Let's look at click analogy: if a user click on sub-component,
that message should be propagated upwards to the parent.

That is, "keydown" should transform to some kind of message, e.g. the resulting cube state
to be passed to the App, which then decides whether to trigger state change or let the cube keep being solved

*/

const TAU = Math.PI * 2;
const axesInfo: [THREE.Vector3, THREE.Euler][] = [
    // UDFBLR
    [new THREE.Vector3(0, 1, 0), new THREE.Euler(-TAU / 4, 0, 0)],
    [new THREE.Vector3(0, -1, 0), new THREE.Euler(TAU / 4, 0, 0)],
    [new THREE.Vector3(0, 0, 1), new THREE.Euler(0, 0, 0)],
    [new THREE.Vector3(0, 0, -1), new THREE.Euler(0, TAU / 2, 0)],
    [new THREE.Vector3(-1, 0, 0), new THREE.Euler(0, -TAU / 4, 0)],
    [new THREE.Vector3(1, 0, 0), new THREE.Euler(0, TAU / 4, 0)],
];


enum CameraState {
    HOME,
    PEEK_UFL,
    PEEK_DFL,
    PEEK_DFR,
    PEEK_UBR,
    PEEK_UBL
}
const roundedFace = ((rounded?: number[], cornerRadius?: number, ) => {
    cornerRadius = cornerRadius || 0.1
    rounded = rounded || [1, 1, 1, 1]
    let geo = new THREE.BufferGeometry()
    let cornerVertices = []
    let cornerCenter = new THREE.Vector3(1 - cornerRadius, 1 - cornerRadius, 0)
    let squareCorner = new THREE.Vector3(1, 1, 0)
    for (let i = 0; i <= 90; i += 10) {
        let degree = (i * Math.PI) / 180
        cornerVertices.push(
            cornerCenter.clone().add(new THREE.Vector3(Math.cos(degree), Math.sin(degree), 0).multiplyScalar(cornerRadius))
        )
    }
    let vertices = []
    for (let i = 0; i < 4; i++) {
        if (rounded[i]) {
            vertices.push(...cornerVertices)
        } else {
            vertices.push(squareCorner.clone())
        }
        cornerVertices = cornerVertices.map(x => x.clone().applyAxisAngle(new Vector3(0, 0, 1), 0.5 * Math.PI))
        squareCorner.applyAxisAngle(new Vector3(0, 0, 1), 0.5 * Math.PI)
    }
    //vertices.push(new Vector3(0, 0, 0))

    //let vertices_float32 = new Float32Array( vertices.length * 3)
    //let vertices_attr = new THREE.BufferAttribute(vertices_float32, 3).copyVector3sArray( vertices)
    // console.log(vertices_attr)
    let faces = []
    for (let i = 0; i< vertices.length; i++) {
        let i1 = (i + 1) % vertices.length;
        faces.push(vertices[vertices.length - 1])
        faces.push(vertices[i])
        faces.push(vertices[i1])
    }
    geo.setFromPoints(faces)

    return geo
})

const getCameraPosFromState = function (cstate: CameraState) : [number[], THREE.Vector3]{
    const cameraPosUFR = [2.5, 3.5, 3]
    const cameraPosUFL = [-2, 3.5, 3]
    const cameraPosDFL = [-2, -3.5, 3]
    const cameraPosDFR = [2, -3.5, 3]
    const cameraPosUBR = [2.5, 3.5, -3]
    const cameraPosUBL = [-2, 3.5, -3]

    const upVecLookingDownUB = new THREE.Vector3(0, 0, -1)
    const upVecLookingDownUBL = new THREE.Vector3(0, 0.1, -1)
    const upVecDefault = new THREE.Vector3(0, 1, 0)
    switch (cstate) {
        case CameraState.HOME: return [cameraPosUFR, upVecDefault]
        case CameraState.PEEK_DFL: return [cameraPosDFL, upVecDefault]
        case CameraState.PEEK_DFR: return [cameraPosDFR, upVecDefault]
        case CameraState.PEEK_UFL: return [cameraPosUFL, upVecDefault]
        case CameraState.PEEK_UBL: return [cameraPosUBL, upVecLookingDownUBL]
        default: return [cameraPosUBR, upVecLookingDownUB]
    }
}
function createPainter() {
    const scene = new THREE.Scene()
    const angle = 50
    const camera = new THREE.PerspectiveCamera(angle, 1, 0.1, 1000)
    const alpha = 0.5
    const enableBorder = true
    const renderer = new THREE.WebGLRenderer({ antialias: true })
    renderer.setPixelRatio(window.devicePixelRatio)
    renderer.domElement.style.display = 'block'
    renderer.domElement.style.width = '100%'
    const controls = new OrbitControls(camera, renderer.domElement)
    const render = () => renderer.render(scene, camera)
    controls.addEventListener('change', render)
    renderer.domElement.addEventListener('webglcontextrestored', render)

    let hintDistance = 3
    let view = CameraState.HOME
    const setCamera = (state: CameraState) => {
        view = state
        const [position, up] = getCameraPosFromState(state)
        const scale = Math.sin(70 / 180 * Math.PI) / Math.sin(angle / 180 * Math.PI)
        camera.up.copy(up)
        camera.position.fromArray(position).multiplyScalar((hintDistance > 5 ? .96 : .9) * scale)
        controls.target.set(0, 0, 0)
        if (!controls.update()) render()
    }

    let stickers_tmpl: THREE.Mesh[], stickerwrap_tmpl: THREE.Mesh
    let obscured_stickers_tmpl: THREE.Group[]
    let greyMaterial: THREE.MeshBasicMaterial

    const geos : THREE.BufferGeometry[] = []; // new THREE.PlaneGeometry(0.89 * mag * 2, 0.89 * mag * 2)
    const cubeMaterials: THREE.Material[] = [];
    const geo_border = new THREE.PlaneGeometry(2.0, 2.0)//1.0 * mag * 2, 1.0 * mag * 2)

    let materials_border = new THREE.MeshBasicMaterial({ color: 0x000000, side: THREE.FrontSide })
    stickerwrap_tmpl = (() => {
        let mesh = new THREE.Mesh(geo_border, materials_border)
        mesh.setRotationFromEuler(axesInfo[0][1])
        return mesh
    })()

    const sticker_scale = 0.88
    const corner_radius = 0.4
    const hint_scale = 0.95

    // Get fill scale based on sticker width setting
    const getFillScale = (widthSetting?: string) => {
        switch (widthSetting) {
            case "Thin": return 0.96
            case "Medium": return 0.92
            case "Thick": return 0.88
            default: return 0.92 // Default to Medium
        }
    }
    const rounded_patterns = [
        [0, 0, 0, 1],
        [0, 0, 1, 1],
        [0, 0, 1, 0],
        [1, 0, 0, 1],
        [1, 1, 1, 1],
        [0, 1, 1, 0],
        [1, 0, 0, 0],
        [1, 1, 0, 0],
        [0, 1, 0, 0]
    ];

    function drawCube(config: Config): THREE.Group {
        const { cube: faces, colorScheme, theme, facesToReveal } = config
        const fill_scale = getFillScale(config.obscureStickerWidth)
        let materials = Array(7).fill(0).map((_, i) => {
            let mat = new THREE.MeshBasicMaterial({ color: colorScheme[i], side: THREE.DoubleSide });
            mat.alphaTest = alpha;
            cubeMaterials.push(mat)
            return mat
        })

        stickers_tmpl = materials.map((mat) => {
            return rounded_patterns.map(pattern => {
                let geo = roundedFace(pattern, corner_radius)
                geos.push(geo)
                let mesh = new THREE.Mesh(geo, mat)
                mesh.scale.set(sticker_scale, sticker_scale, sticker_scale)
                mesh.setRotationFromEuler(axesInfo[0][1])
                return mesh
            })
        }).flat()

        // Create obscured stickers with grey fill and colored border
        greyMaterial = new THREE.MeshBasicMaterial({ color: colorScheme[6], side: THREE.DoubleSide, alphaTest: alpha })
        cubeMaterials.push(greyMaterial)

        obscured_stickers_tmpl = materials.map((mat) => {
            return rounded_patterns.map(pattern => {
                // Create a group for the obscured sticker
                const group = new THREE.Group()

                // Grey fill (slightly smaller and behind)
                let fillGeo = roundedFace(pattern, corner_radius)
                geos.push(fillGeo)
                let fillMesh = new THREE.Mesh(fillGeo, greyMaterial)
                fillMesh.scale.set(sticker_scale * fill_scale, sticker_scale * fill_scale, sticker_scale * fill_scale)
                fillMesh.setRotationFromEuler(axesInfo[0][1])
                fillMesh.position.y = 0.01 // Small offset to prevent z-fighting
                group.add(fillMesh)

                // Colored border (original size)
                let borderGeo = roundedFace(pattern, corner_radius)
                geos.push(borderGeo)
                let borderMesh = new THREE.Mesh(borderGeo, mat)
                borderMesh.scale.set(sticker_scale, sticker_scale, sticker_scale)
                borderMesh.setRotationFromEuler(axesInfo[0][1])
                group.add(borderMesh)

                return group
            })
        }).flat()



        let hint_mesh = Array(7).fill(0).map((_, i) => {
            let color = (theme === "bright")
                ? mixHexLrgb(colorScheme[i], '#ffffff', 0.18)
                : mixHexLrgb(colorScheme[i], '#000000', 0.35)

            let mat = new THREE.MeshBasicMaterial({ color, side: THREE.DoubleSide });
            cubeMaterials.push(mat)

            let geo = roundedFace([1,1,1,1], corner_radius)
            geos.push(geo)
            let mesh = new THREE.Mesh(geo, mat)
            mesh.scale.set(hint_scale, hint_scale, hint_scale)
            mesh.setRotationFromEuler(axesInfo[0][1])
            return mesh
        })

        // Create obscured hint stickers with grey fill and colored border
        let obscured_hint_mesh = Array(7).fill(0).map((_, i) => {
            // Create a group for the obscured hint sticker
            const group = new THREE.Group()

            // Grey fill (slightly smaller)
            let fillGeo = roundedFace([1,1,1,1], corner_radius)
            geos.push(fillGeo)
            let fillMesh = new THREE.Mesh(fillGeo, hint_mesh[6].material)
            fillMesh.scale.set(hint_scale * fill_scale, hint_scale * fill_scale, hint_scale * fill_scale)
            fillMesh.setRotationFromEuler(axesInfo[0][1])
            fillMesh.position.y = -0.01 // Small offset to prevent z-fighting
            group.add(fillMesh)

            // Colored border (original size)
            let borderGeo = roundedFace([1,1,1,1], corner_radius)
            geos.push(borderGeo)
            let borderMesh = new THREE.Mesh(borderGeo, hint_mesh[i].material)
            borderMesh.scale.set(hint_scale, hint_scale, hint_scale)
            borderMesh.setRotationFromEuler(axesInfo[0][1])
            group.add(borderMesh)

            return group
        })


        const cube = new THREE.Group();
        for (let i = 0; i < 6; i++) {
            const cubie = new THREE.Group();
            const rot = new THREE.Matrix4().makeRotationFromEuler(axesInfo[i][1]);
            const rot1 = new THREE.Matrix4().makeRotationFromEuler(axesInfo[1][1]);
            cubie.setRotationFromMatrix(rot.multiply(rot1))
            for (let z = -1; z <= 1; z++) {
                for (let x = -1; x <= 1; x++) {
                    let idx = (z + 1) * 3 + (x + 1)
                    let colorIndex = faces[i][idx]
                    let isLRColor = colorIndex === Face.L || colorIndex === Face.R
                    let isCorner = (x === -1 || x === 1) && (z === -1 || z === 1)
                    let shouldObscure = config.obscureNonLR && !isLRColor
                    let shouldMaskCorner = config.obscureCornerMask && isCorner && !isLRColor

                    // If corner masking is on, replace non-LR corner colors with grey
                    let effectiveColorIndex = shouldMaskCorner ? 6 : colorIndex

                    const curr_tmpl = (shouldObscure && !shouldMaskCorner) ? obscured_stickers_tmpl[colorIndex * 9 + idx] : stickers_tmpl[effectiveColorIndex * 9 + idx]
                    const sticker = curr_tmpl.clone()
                    const stickerwrap = stickerwrap_tmpl.clone()

                    const eps = 0.05
                    sticker.position.copy(new THREE.Vector3(x * 2, 3, z * 2))
                    stickerwrap.position.copy(new THREE.Vector3(x * 2, 3 - eps, z * 2))

                    if (facesToReveal.indexOf(i) > -1) { // (i === 5 && mode === "UF")) {
                        let isLRColor = colorIndex === Face.L || colorIndex === Face.R
                        let shouldObscureHint = config.obscureNonLR && !isLRColor
                        const stickerhint = (shouldObscureHint && !shouldMaskCorner) ?
                            obscured_hint_mesh[faces[i][idx]].clone() :
                            hint_mesh[effectiveColorIndex].clone()
                        stickerhint.position.copy(new THREE.Vector3(x * 2, 3 + hintDistance, z * 2))
                        cubie.add(stickerhint)
                    }
                    if (enableBorder)
                        cubie.add(stickerwrap)

                    cubie.add(sticker)
                }

            }
            cube.add(cubie)
        }
        cube.scale.set(1 / 3, 1 / 3, 1 / 3)
        return cube
    }

    let cubeG: THREE.Group | undefined
    const clearCube = () => {
        if (cubeG) {
            scene.remove(cubeG)
            cubeG.clear()
        }
        geos.splice(0).forEach(g => g.dispose())
        cubeMaterials.splice(0).forEach(material => material.dispose())
    }

    const update = (config: Config) => {
        const resetCamera = !cubeG || (config.hintDistance ?? 3) !== hintDistance
        clearCube()
        hintDistance = config.hintDistance ?? 3
        renderer.setSize(config.width, config.height, false)
        camera.aspect = config.width / config.height
        camera.updateProjectionMatrix()
        renderer.setClearColor(config.theme === 'bright' ? '#eeeeef' : '#252525')
        cubeG = drawCube(config)
        scene.add(cubeG)
        if (resetCamera) setCamera(view)
        else render()
    }

    const cleanup = () => {
        controls.removeEventListener('change', render)
        renderer.domElement.removeEventListener('webglcontextrestored', render)
        clearCube()
        materials_border.dispose()
        geo_border.dispose()
        controls.dispose()
        renderer.dispose()
        renderer.forceContextLoss()
    }
    return { canvas: renderer.domElement, update, setCamera, cleanup }
}

function CubeSim(props: Config) {
    const mount = React.useRef<HTMLDivElement | null>(null)
    const painter = React.useRef<ReturnType<typeof createPainter> | null>(null)

    useEffect( () => {
        const instance = createPainter()
        painter.current = instance
        mount.current!.appendChild(instance.canvas)
        return () => {
            instance.canvas.remove()
            instance.cleanup()
            painter.current = null
        };
    }, []);

    const inputBlocked = useTrainingHost()?.inputBlocked;
    useEffect(() => {
        if (!painter.current || inputBlocked) return;
        const { setCamera } = painter.current;
        const views = new Map([
            ['1', CameraState.PEEK_DFL], ['2', CameraState.PEEK_DFR],
            ['3', CameraState.PEEK_UFL], ['9', CameraState.PEEK_UBL], ['0', CameraState.PEEK_UBR],
        ]);
        let held: string | undefined;
        function downHandler(event: KeyboardEvent) {
            const view = views.get(event.key);
            if (view === undefined || event.repeat || !allowsTrainingShortcut(event)) return;
            held = event.code || event.key;
            setCamera(view);
        }
        function resetCamera() {
            if (held === undefined) return;
            held = undefined;
            setCamera(CameraState.HOME);
        }
        function upHandler(event: KeyboardEvent) {
            if (held === (event.code || event.key)) resetCamera();
        }
        window.addEventListener('keydown', downHandler);
        window.addEventListener('keyup', upHandler);
        window.addEventListener('blur', resetCamera);
        return () => {
            window.removeEventListener('keydown', downHandler);
            window.removeEventListener('keyup', upHandler);
            window.removeEventListener('blur', resetCamera);
            if (painter.current) resetCamera();
        };
    }, [inputBlocked]);

    useEffect(() => {
        painter.current?.update(props)
    }, [props])

    return <div
        ref={mount}
        style={{ width: props.width, maxWidth: '100%', zIndex: 1 }}
    />;
}

// Roux selectors regenerate facelets and colors on unrelated parent renders.
export default React.memo(CubeSim, (a, b) =>
    a.width === b.width && a.height === b.height && a.theme === b.theme &&
    a.hintDistance === b.hintDistance && a.obscureNonLR === b.obscureNonLR &&
    a.obscureStickerWidth === b.obscureStickerWidth && a.obscureCornerMask === b.obscureCornerMask &&
    arrayEqual(a.facesToReveal, b.facesToReveal) && arrayEqual(a.colorScheme, b.colorScheme) &&
    a.cube.length === b.cube.length && a.cube.every((face, index) => arrayEqual(face, b.cube[index]))
)
