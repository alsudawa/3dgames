import * as THREE from 'three';
import { Scene } from '../engine/Scene.js';
import { GameObject } from '../engine/GameObject.js';
import { intersects } from '../engine/Collision.js';
import * as Proc from '../assets/ProceduralAssets.js';
import { PlatformerController } from '../components/PlatformerController.js';
import { OrbitFollowCamera } from '../components/OrbitFollowCamera.js';
import { Spin } from '../components/Spin.js';
import { Component } from '../engine/Component.js';

/**
 * A 2.5D demo built entirely from self-made procedural assets: a textured
 * ground, a low-poly character, jumpable platforms, decorative trees, and
 * spinning collectibles. Demonstrates the full environment end to end.
 *
 * Want external assets instead? See README "Using external assets" and swap
 * the procedural prefabs for `AssetManager.loadModel(...)` results.
 */
export class DemoScene extends Scene {
  constructor() {
    super('Demo');
    this.score = 0;
  }

  onEnter(ctx) {
    this._setupEnvironment();
    this._setupLights();
    this._buildLevel();
    this._spawnPlayer(ctx);
    this._spawnCollectibles();
  }

  _setupEnvironment() {
    // Sky-ish gradient background + fog for depth.
    this.three.background = new THREE.Color(0x223047);
    this.three.fog = new THREE.Fog(0x223047, 30, 70);
  }

  _setupLights() {
    const hemi = new THREE.HemisphereLight(0xbfd4ff, 0x404033, 0.6);
    this.three.add(hemi);

    const sun = new THREE.DirectionalLight(0xfff2d6, 2.2);
    sun.position.set(12, 18, 8);
    sun.castShadow = true;
    sun.shadow.mapSize.set(2048, 2048);
    sun.shadow.camera.near = 1;
    sun.shadow.camera.far = 60;
    const d = 25;
    sun.shadow.camera.left = -d;
    sun.shadow.camera.right = d;
    sun.shadow.camera.top = d;
    sun.shadow.camera.bottom = -d;
    sun.shadow.bias = -0.0004;
    this.three.add(sun);
  }

  _buildLevel() {
    // Ground.
    const groundGO = new GameObject('Ground');
    groundGO.setMesh(Proc.ground({ size: 60 }));
    groundGO.position.y = 0;
    groundGO.aabbSize = new THREE.Vector3(30, 0.5, 30);
    groundGO.position.y = -0.5; // top surface sits at y=0
    this.add(groundGO);

    // Platforms to jump between (own assets: procedural blocks).
    const platforms = [
      { x: 4, y: 1, z: 0, w: 3, h: 0.5, d: 3, c: 0x7e8aa6 },
      { x: 8, y: 2.2, z: -2, w: 3, h: 0.5, d: 3, c: 0x8b97b3 },
      { x: 11, y: 3.4, z: 1, w: 3, h: 0.5, d: 3, c: 0x99a4bf },
      { x: -5, y: 1.4, z: 3, w: 4, h: 0.5, d: 2, c: 0x7e8aa6 },
      { x: -8, y: 2.6, z: -3, w: 2.5, h: 0.5, d: 2.5, c: 0x8b97b3 },
    ];
    const blockTex = Proc.noiseTexture({ base: '#6c7a96', contrast: 18, repeat: 2 });
    for (const p of platforms) {
      const go = new GameObject('Platform');
      go.setMesh(
        Proc.block({ width: p.w, height: p.h, depth: p.d, color: p.c, texture: blockTex })
      );
      go.position.set(p.x, p.y, p.z);
      go.aabbSize = new THREE.Vector3(p.w / 2, p.h / 2, p.d / 2);
      this.add(go);
    }

    // Boundary walls so the player can't wander off the ground.
    const wallSpecs = [
      { x: 0, z: -15, w: 60, d: 1 },
      { x: 0, z: 15, w: 60, d: 1 },
      { x: -15, z: 0, w: 1, d: 60 },
      { x: 15, z: 0, w: 1, d: 60 },
    ];
    for (const w of wallSpecs) {
      const go = new GameObject('Wall');
      go.setMesh(Proc.block({ width: w.w, height: 3, depth: w.d, color: 0x39414f }));
      go.position.set(w.x, 1.5, w.z);
      go.aabbSize = new THREE.Vector3(w.w / 2, 1.5, w.d / 2);
      this.add(go);
    }

    // Decorative trees (no colliders).
    const treeSpots = [
      [-10, 6], [10, 8], [-12, -8], [13, -10], [6, 11], [-7, 9],
    ];
    for (const [x, z] of treeSpots) {
      const go = new GameObject('Tree');
      go.setMesh(Proc.tree());
      go.position.set(x, 0, z);
      go.rotation.y = Math.random() * Math.PI * 2;
      const s = 0.8 + Math.random() * 0.7;
      go.scale.setScalar(s);
      this.add(go);
    }
  }

  _spawnPlayer(ctx) {
    const player = new GameObject('Player').addTag('player');
    const avatar = Proc.character({ color: 0x4fc3f7 });
    // The avatar's feet sit at local y=0; drop it so they align with the
    // bottom of the collision box (half-height 0.85 below the centre).
    avatar.position.y = -0.85;
    player.setMesh(avatar);
    player.position.set(0, 2, 0);
    player.aabbSize = new THREE.Vector3(0.4, 0.85, 0.4);
    player.add(new PlatformerController({ planeLock: 'xz', speed: 6, jumpSpeed: 9 }));
    this.add(player);
    this.player = player;

    // Camera rig follows the player.
    const camRig = new GameObject('CameraRig');
    camRig.add(
      new OrbitFollowCamera({ target: player, distance: 14, pitch: 0.7, height: 1.2 })
    );
    this.add(camRig);
  }

  _spawnCollectibles() {
    const spots = [
      [4, 1.8, 0], [8, 3.0, -2], [11, 4.2, 1],
      [-5, 2.2, 3], [-8, 3.4, -3], [0, 1.0, 5], [2, 1.0, -6],
    ];
    this.coins = [];
    for (const [x, y, z] of spots) {
      const coin = new GameObject('Coin').addTag('coin');
      coin.setMesh(Proc.collectible());
      coin.position.set(x, y, z);
      coin.aabbSize = new THREE.Vector3(0.4, 0.4, 0.4);
      coin.add(new Spin({ speed: 2.5, bob: 0.15 }));
      this.add(coin);
      this.coins.push(coin);
    }
  }

  onUpdate(_dt, ctx) {
    // Collect coins on overlap with the player.
    if (!this.player) return;
    for (const coin of this.coins) {
      if (coin.alive && intersects(this.player, coin)) {
        coin.destroy();
        this.score += 1;
        updateScore(this.score, this.coins.length);
      }
    }
  }
}

function updateScore(score, total) {
  const hud = document.getElementById('hud');
  if (!hud) return;
  let line = document.getElementById('score-line');
  if (!line) {
    line = document.createElement('div');
    line.id = 'score-line';
    line.style.marginTop = '6px';
    hud.appendChild(line);
  }
  line.innerHTML = `<b>Coins:</b> ${score} / ${total}`;
}
