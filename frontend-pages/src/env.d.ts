/// <reference types="astro/client" />

declare namespace App {
  interface Locals {
    runtime?: {
      env?: {
        BACKEND_API_URL?: string;
      };
    };
  }
}
