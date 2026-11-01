package com.localfunding;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.scheduling.annotation.EnableScheduling;

@SpringBootApplication
@EnableScheduling
public class LocalFundingApplication {

    public static void main(String[] args) {

        SpringApplication.run(
                LocalFundingApplication.class,
                args
        );
    }
}