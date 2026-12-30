package com.matrimonial.app.config;

import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.slf4j.MDC;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.Ordered;
import org.springframework.core.annotation.Order;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;

import java.io.IOException;
import java.util.UUID;

/**
 * Low-overhead correlation-ID and slow-request logging filter.
 * Fast 2xx requests log at DEBUG only; slow requests (>= threshold) and 4xx/5xx log at WARN/ERROR.
 */
@Component
@Order(Ordered.HIGHEST_PRECEDENCE)
public class CorrelationIdFilter extends OncePerRequestFilter {

    private static final Logger log = LoggerFactory.getLogger(CorrelationIdFilter.class);
    private static final String HEADER_REQUEST_ID = "X-Request-Id";
    private static final String MDC_KEY = "reqId";

    private final long slowRequestThresholdMs;

    public CorrelationIdFilter(
            @Value("${matrimonial.logging.slow-request-ms:500}") long slowRequestThresholdMs) {
        this.slowRequestThresholdMs = slowRequestThresholdMs;
    }

    @Override
    protected boolean shouldNotFilter(HttpServletRequest request) {
        String path = request.getRequestURI();
        return path.startsWith("/swagger-ui")
                || path.startsWith("/v3/api-docs")
                || path.startsWith("/h2-console")
                || path.equals("/api/public/health");
    }

    @Override
    protected void doFilterInternal(HttpServletRequest request, HttpServletResponse response, FilterChain filterChain)
            throws ServletException, IOException {
        String reqId = request.getHeader(HEADER_REQUEST_ID);
        if (reqId == null || reqId.isBlank()) {
            reqId = UUID.randomUUID().toString().substring(0, 8);
        }
        MDC.put(MDC_KEY, reqId);
        response.setHeader(HEADER_REQUEST_ID, reqId);

        long startNanos = System.nanoTime();
        try {
            filterChain.doFilter(request, response);
        } finally {
            long durationMs = (System.nanoTime() - startNanos) / 1_000_000L;
            int status = response.getStatus();
            if (status >= 500) {
                log.error("{} {} -> {} ({} ms)", request.getMethod(), request.getRequestURI(), status, durationMs);
            } else if (status >= 400 || durationMs >= slowRequestThresholdMs) {
                log.warn("{} {} -> {} ({} ms){}",
                        request.getMethod(),
                        request.getRequestURI(),
                        status,
                        durationMs,
                        durationMs >= slowRequestThresholdMs ? " [SLOW]" : "");
            } else if (log.isDebugEnabled()) {
                log.debug("{} {} -> {} ({} ms)", request.getMethod(), request.getRequestURI(), status, durationMs);
            }
            MDC.remove(MDC_KEY);
        }
    }
}
