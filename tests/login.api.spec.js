import { test, expect } from "@playwright/test";

test("Login with correct credentials", async ({ request }) => {
    const res = await request.post("/users/login", {
        data: {
            email: "customer@practicesoftwaretesting.com",
            password: "welcome01"
        }
    });
    expect(res.status()).toBe(200);
    const body = await res.json();
    expect(body).toHaveProperty("access_token");
});

test("Login with wrong password", async ({ request }) => {
    const res = await request.post("/users/login", {
        data: {
            email: "customer@practicesoftwaretesting.com",
            password: "wrong-welcome01"
        }
    });

    expect(res.status()).toBe(401);
    const body = await res.json();
    expect(body).toHaveProperty("error");
});

test("GET user profile with token", async ({ request }) => {
    const res = await request.post("/users/login", {
        data: {
            email: "customer@practicesoftwaretesting.com",
            password: "welcome01"
        }
    })

    const body = await res.json();
    const token = body.access_token;
    const userRs = await request.get("/users/me", {
        headers: {
            Authorization: `Bearer ${token}`
        }
    });
    expect(userRs.status()).toBe(200);
    const user = await userRs.json();
    expect(user.email).toBe("customer@practicesoftwaretesting.com");

});
test("GET user profile without token", async ({ request }) => {
    const userRs = await request.get("/users/me");
   expect(userRs.status()).toBe(401);
});
