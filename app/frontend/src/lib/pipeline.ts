import type { Artifact, PipelineStage } from '@/lib/types';

export const STAGES = ['代码拉取', '构建', '生成Dockerfile', '生成Chart包', '发布测试环境', '接口测试', '漏洞扫描', '更新Chart版本标记'];

type Ctx = Pick<Artifact, 'module' | 'repo' | 'branch' | 'commit' | 'version' | 'chartVersion' | 'tests' | 'vulns'> & { gate: number };

const image = (a: Pick<Artifact, 'module' | 'version'>) => `harbor.ops.local/apps/${a.module}:${a.version}`;

export function logsFor(i: number, a: Ctx): string[] {
  switch (i) {
    case 0:
      return [`$ git clone ${a.repo} -b ${a.branch} --depth 1`, `Cloning into '${a.module}'...`, `HEAD is now at ${a.commit} feat: 迭代 ${a.version}`, '代码拉取完成'];
    case 1:
      return ['$ mvn clean package -DskipTests -T 4', '[INFO] Reactor Build Order: common, api, service, web', `[INFO] Building jar: target/${a.module}.jar (86.4 MB)`, '[INFO] BUILD SUCCESS'];
    case 2:
      return ['根据应用类型自动生成 Dockerfile（Java 17 / Spring Boot 模板）', `$ docker build -t ${image(a)} .`, 'Step 6/6 : ENTRYPOINT ["java","-jar","/app/app.jar"]', `$ docker push ${image(a)}`, 'digest: sha256:7f3c9e1a…b42d size: 2417'];
    case 3:
      return [`$ helm create ${a.module} && 渲染 values.yaml`, `image.repository=harbor.ops.local/apps/${a.module}, image.tag=${a.version}`, `$ helm package ./${a.module} --version ${a.chartVersion}`, `Successfully packaged chart: ${a.module}-${a.chartVersion}.tgz`, '$ helm push → chartmuseum/ops-charts'];
    case 4:
      return [`$ helm upgrade --install ${a.module} ops-charts/${a.module} --version ${a.chartVersion} -n test`, 'Release has been upgraded. Happy Helming!', `deployment "${a.module}" successfully rolled out (3/3 ready)`, '健康检查 /actuator/health → UP'];
    case 5:
      return [`执行接口自动化用例 ${a.tests.total} 个（契约测试 + 冒烟）`, `通过 ${a.tests.pass} · 失败 ${a.tests.fail} · 跳过 ${a.tests.total - a.tests.pass - a.tests.fail}`, '核心接口 P99 延迟 182ms（阈值 300ms）', a.tests.fail ? '✕ 存在失败用例，流水线终止' : '接口测试通过'];
    case 6: {
      const blocked = a.vulns.high > a.gate;
      return [
        `$ trivy image ${image(a)} --severity HIGH,CRITICAL,MEDIUM`,
        `高危 ${a.vulns.high} · 中危 ${a.vulns.medium} · 低危 ${a.vulns.low}`,
        ...(a.vulns.high ? ['HIGH CVE-2026-31337 openssl 3.0.8 → 修复版本 3.0.15'] : []),
        `质量门禁：高危漏洞 ≤ ${a.gate}`,
        blocked ? '✕ 门禁未通过，流水线终止，请修复后重试' : '✓ 门禁通过',
      ];
    }
    default:
      return ['$ helm push 更新 Chart 注解 ops/tested=true', `${a.module}-${a.chartVersion} → 标记为 ${a.chartVersion}-tested`, '制品已可用于生产发布'];
  }
}

export const freshStages = (): PipelineStage[] => STAGES.map((name) => ({ name, status: '等待', duration: 0, logs: [] }));

export const dockerfileOf = (a: Artifact) => `FROM eclipse-temurin:17-jre
LABEL app="${a.module}" version="${a.version}" commit="${a.commit}"
WORKDIR /app
COPY target/${a.module}.jar /app/app.jar
ENV JAVA_OPTS="-Xms1g -Xmx2g -XX:+UseG1GC"
EXPOSE 8080
HEALTHCHECK CMD curl -f http://localhost:8080/actuator/health || exit 1
ENTRYPOINT ["sh","-c","java $JAVA_OPTS -jar /app/app.jar"]`;

export const chartOf = (a: Artifact) => `apiVersion: v2
name: ${a.module}
description: ${a.app}
type: application
version: ${a.chartVersion}${a.chartTag ? `-${a.chartTag}` : ''}
appVersion: "${a.version}"
annotations:
  ops/tested: "${a.chartTag === 'tested'}"
  ops/commit: "${a.commit}"`;

export const valuesOf = (a: Artifact) => `replicaCount: 3
image:
  repository: harbor.ops.local/apps/${a.module}
  tag: "${a.version}"
service:
  port: 8080
resources:
  limits: { cpu: "2", memory: 4Gi }
  requests: { cpu: 500m, memory: 2Gi }
probes:
  readiness: /actuator/health/readiness`;
