package com.crbms.common.exception;

import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.ResponseStatus;

@ResponseStatus(HttpStatus.UNPROCESSABLE_ENTITY)
public class ResourceUnderMaintenanceException extends RuntimeException {
    public ResourceUnderMaintenanceException(String message) {
        super(message);
    }
}
