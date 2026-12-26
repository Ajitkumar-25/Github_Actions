const request = require("supertest");
const app = require("./app");

describe("API routes", () => {
  test("GET / returns deployment info", async () => {
    const res = await request(app).get("/");
    expect(res.statusCode).toBe(200);
    expect(res.body.status).toBe("deployed");
    expect(res.body.message).toContain("V2");
  });

  test("GET /health returns ok", async () => {
    const res = await request(app).get("/health");
    expect(res.statusCode).toBe(200);
    expect(res.body.status).toBe("ok");
  });

  test("POST /add adds two numbers", async () => {
    const res = await request(app).post("/add").send({ a: 2, b: 3 });
    expect(res.statusCode).toBe(200);
    expect(res.body.result).toBe(5);
  });

  test("POST /add rejects invalid input", async () => {
    const res = await request(app).post("/add").send({ a: "x", b: 3 });
    expect(res.statusCode).toBe(400);
  });
});