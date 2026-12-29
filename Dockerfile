# Static site served by nginx as a non-root user on port 8080.
FROM nginxinc/nginx-unprivileged:1.31.7-alpine

# Pick up Alpine security fixes the base image doesn't have yet (the Trivy scan fails on fixable HIGH/CRITICAL).
USER root
# Changes daily in CI (build-arg OS_REFRESH) so the upgrade layer below is not served stale from the build cache.
ARG OS_REFRESH=unset
RUN apk upgrade --no-cache
USER 101

COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY site/ /usr/share/nginx/html/

EXPOSE 8080
