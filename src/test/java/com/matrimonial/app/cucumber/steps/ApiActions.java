package com.matrimonial.app.cucumber.steps;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.matrimonial.app.cucumber.TestContext;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Component;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;
import org.springframework.test.web.servlet.request.MockMvcRequestBuilders;

import java.util.LinkedHashMap;
import java.util.Map;

@Component
public class ApiActions {

    public static class ApiResult {
        private final int status;
        private final String body;

        public ApiResult(int status, String body) {
            this.status = status;
            this.body = body;
        }

        public int getStatus() {
            return status;
        }

        public String getBody() {
            return body;
        }
    }

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @Autowired
    private TestContext context;

    public ApiResult execute(String method, String path, String token, String json) throws Exception {
        MockHttpServletRequestBuilder builder;
        switch (method.toUpperCase()) {
            case "GET" -> builder = MockMvcRequestBuilders.get(path);
            case "POST" -> builder = MockMvcRequestBuilders.post(path);
            case "PUT" -> builder = MockMvcRequestBuilders.put(path);
            case "DELETE" -> builder = MockMvcRequestBuilders.delete(path);
            default -> throw new IllegalArgumentException("Unsupported HTTP method: " + method);
        }

        if (token != null) {
            builder.header("Authorization", "Bearer " + token);
        }
        if (json != null) {
            builder.contentType(MediaType.APPLICATION_JSON).content(json);
        }

        MvcResult result = mockMvc.perform(builder).andReturn();
        return new ApiResult(result.getResponse().getStatus(), result.getResponse().getContentAsString());
    }

    public ApiResult get(String path, String token) throws Exception {
        return execute("GET", path, token, null);
    }

    public ApiResult post(String path, String token, Object body) throws Exception {
        return execute("POST", path, token, toJson(body));
    }

    public ApiResult postRaw(String path, String token, String json) throws Exception {
        return execute("POST", path, token, json);
    }

    public ApiResult delete(String path, String token) throws Exception {
        return execute("DELETE", path, token, null);
    }

    public String toJson(Object body) throws Exception {
        return objectMapper.writeValueAsString(body);
    }

    public String authBody(String email, String password, String fullName) throws Exception {
        Map<String, Object> body = new LinkedHashMap<>();
        body.put("email", email);
        body.put("password", password);
        body.put("fullName", fullName);
        return toJson(body);
    }

    public String loginBody(String email, String password) throws Exception {
        Map<String, Object> body = new LinkedHashMap<>();
        body.put("email", email);
        body.put("password", password);
        return toJson(body);
    }

    public void record(ApiResult result) {
        context.setLastResponse(result.getBody());
        context.setLastStatus(result.getStatus());
    }
}