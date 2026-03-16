import * as THREE from 'three';

export class GhostConveyor {
    constructor(scene) {
        this.scene = scene;
        this.ghostMeshes = [];
        this.raycaster = new THREE.Raycaster();
        this.mouse = new THREE.Vector2();
        this.isVisible = false;
        this.linkedEndpoint = null;
    }

    createStraightGhost(startPos, direction, length, width, height) {
        const geometry = new THREE.BoxGeometry(width * 1.05, 0.1, length);
        const material = new THREE.MeshBasicMaterial({
            color: 0x00ff00,
            transparent: true,
            opacity: 0.4,
            wireframe: true
        });

        const mesh = new THREE.Mesh(geometry, material);

        mesh.position.copy(startPos);
        mesh.position.add(direction.clone().multiplyScalar(length / 2));

        const angle = Math.atan2(direction.x, direction.z);
        mesh.rotation.y = angle;

        mesh.userData = {
            type: 'straight',
            startPos: startPos.clone(),
            direction: direction.clone(),
            length: length,
            width: width,
            height: height,
            isEndpoint: true
        };

        this.scene.add(mesh);
        this.ghostMeshes.push(mesh);

        return mesh;
    }

    createCurvedGhost(startPos, direction, radius, angle, width, height) {
        const curveAngle = Math.PI * (angle / 180);

        const shape = new THREE.Shape();
        const frameWidth = 0.1;
        shape.moveTo(-frameWidth / 2, -0.05);
        shape.lineTo(frameWidth / 2, -0.05);
        shape.lineTo(frameWidth / 2, 0.05);
        shape.lineTo(-frameWidth / 2, 0.05);
        shape.closePath();

        const curvePoints = [];
        const segmentCount = 16;
        for (let i = 0; i <= segmentCount; i++) {
            const t = i / segmentCount;
            const currentAngle = t * curveAngle;
            const x = Math.cos(currentAngle) * radius;
            const z = Math.sin(currentAngle) * radius;
            curvePoints.push(new THREE.Vector3(x, 0, z));
        }

        const path = new THREE.CatmullRomCurve3(curvePoints);

        const geometry = new THREE.ExtrudeGeometry(shape, {
            steps: segmentCount,
            bevelEnabled: false,
            extrudePath: path
        });

        const material = new THREE.MeshBasicMaterial({
            color: 0x00ff00,
            transparent: true,
            opacity: 0.4,
            wireframe: true
        });

        const mesh = new THREE.Mesh(geometry, material);

        const startAngle = Math.atan2(direction.z, direction.x);
        mesh.position.copy(startPos);
        mesh.position.y = height;
        mesh.rotation.y = startAngle;

        mesh.userData = {
            type: 'curved',
            startPos: startPos.clone(),
            direction: direction.clone(),
            radius: radius,
            angle: angle,
            width: width,
            height: height,
            isEndpoint: true
        };

        this.scene.add(mesh);
        this.ghostMeshes.push(mesh);

        return mesh;
    }

    createConnectionLine(startPos, endPos) {
        const points = [startPos, endPos];
        const geometry = new THREE.BufferGeometry().setFromPoints(points);
        const material = new THREE.LineBasicMaterial({
            color: 0x00ff00,
            transparent: true,
            opacity: 0.6
        });

        const line = new THREE.Line(geometry, material);
        line.userData = {
            type: 'connection',
            startPos: startPos.clone(),
            endPos: endPos.clone(),
            isEndpoint: true
        };

        this.scene.add(line);
        this.ghostMeshes.push(line);

        return line;
    }

    setEndpoint(endpoint) {
        this.linkedEndpoint = endpoint;
    }

    clear() {
        this.ghostMeshes.forEach(mesh => {
            this.scene.remove(mesh);
            if (mesh.geometry) mesh.geometry.dispose();
            if (mesh.material) mesh.material.dispose();
        });
        this.ghostMeshes = [];
        this.linkedEndpoint = null;
    }

    setVisible(visible) {
        this.isVisible = visible;
        this.ghostMeshes.forEach(mesh => {
            mesh.visible = visible;
        });
    }

    updateHoverState(mouseX, mouseY, camera) {
        if (!this.isVisible) return null;

        this.mouse.x = mouseX;
        this.mouse.y = mouseY;
        this.raycaster.setFromCamera(this.mouse, camera);

        const intersects = this.raycaster.intersectObjects(this.ghostMeshes, true);

        if (intersects.length > 0) {
            const hitMesh = intersects[0].object;
            if (hitMesh.userData && hitMesh.userData.isEndpoint) {
                return hitMesh.userData;
            }
        }

        return null;
    }

    highlightEndpoint(endpointMesh, highlight = true) {
        if (endpointMesh && endpointMesh.material) {
            if (highlight) {
                endpointMesh.material.color.setHex(0xffff00);
                endpointMesh.material.opacity = 0.7;
            } else {
                endpointMesh.material.color.setHex(0x00ff00);
                endpointMesh.material.opacity = 0.4;
            }
        }
    }

    getEndpointMeshes() {
        return this.ghostMeshes.filter(mesh => mesh.userData && mesh.userData.isEndpoint);
    }

    dispose() {
        this.clear();
    }
}
