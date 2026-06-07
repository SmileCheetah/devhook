import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { detectStackFromFiles } from "../detectStackFromFiles.js";

describe("detectStackFromFiles", () => {
  it("React가 포함된 package.json에서 React를 감지한다", () => {
    const stacks = detectStackFromFiles(
      "package.json",
      JSON.stringify({
        dependencies: {
          react: "^19.0.0"
        }
      })
    );

    assert.ok(stacks.includes("React"));
  });

  it("Spring Boot가 포함된 build.gradle에서 Spring Boot를 감지한다", () => {
    const stacks = detectStackFromFiles("build.gradle", "implementation 'org.springframework.boot:spring-boot-starter-web'");

    assert.ok(stacks.includes("Spring Boot"));
  });

  it("Django가 포함된 requirements.txt에서 Django를 감지한다", () => {
    const stacks = detectStackFromFiles("requirements.txt", "django==5.0.0\nrequests==2.31.0");

    assert.ok(stacks.includes("Django"));
  });

  it("jest가 devDependencies에 있을 때 Jest를 감지한다", () => {
    const stacks = detectStackFromFiles(
      "package.json",
      JSON.stringify({
        devDependencies: {
          jest: "^30.0.0"
        }
      })
    );

    assert.ok(stacks.includes("Jest"));
  });

  it("빈 파일 또는 깨진 JSON은 에러 없이 빈 배열을 반환한다", () => {
    assert.deepEqual(detectStackFromFiles("package.json", ""), []);
    assert.deepEqual(detectStackFromFiles("package.json", "{ broken json"), []);
  });

  it("docker-compose.yml에 mysql 키워드가 있으면 MySQL을 감지한다", () => {
    const stacks = detectStackFromFiles(
      "docker-compose.yml",
      `
      services:
        db:
          image: mysql:8
      `
    );

    assert.ok(stacks.includes("MySQL"));
  });
});
