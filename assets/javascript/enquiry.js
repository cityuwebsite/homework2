(function () {
  const App = window.App;

  function saveEnquiry(payload) {
    const list = App.storage.readJSON(App.keys.ENQUIRIES, []);
    list.unshift({
      enquiry_id: "enq_" + Date.now(),
      created_at: new Date().toISOString(),
      name: payload.name,
      email: payload.email,
      topic: payload.topic,
      message: payload.message,
    });
    App.storage.writeJSON(App.keys.ENQUIRIES, list);
  }

  document.addEventListener("DOMContentLoaded", () => {
    const form = document.getElementById("enquiry-form");
    if (!form) return;
    const success = document.getElementById("enquiry-success");
    form.addEventListener("submit", (event) => {
      event.preventDefault();
      const data = new FormData(form);
      const name = String(data.get("name") || "").trim();
      const email = String(data.get("email") || "").trim();
      const topic = String(data.get("topic") || "").trim();
      const message = String(data.get("message") || "").trim();
      if (!name || !email || !topic || !message) {
        App.showToast("All fields are required.");
        return;
      }
      saveEnquiry({ name, email, topic, message });
      form.reset();
      success.classList.remove("hidden");
      App.showToast("Enquiry saved.");
    });
  });

  App.Enquiry = { saveEnquiry };
})();
