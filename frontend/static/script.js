
// ==========================================
// AMBULANCE AI - DASHBOARD
// ==========================================


// 1. SIDEBAR NAVIGATION

function showSection(sectionId, button) {

    document.querySelectorAll(".page-section").forEach(section => {
        section.style.display = "none";
    });

    const selectedSection = document.getElementById(sectionId);

    if (selectedSection) {
        selectedSection.style.display = "block";
    }

    document.querySelectorAll(".sidebar-menu button").forEach(btn => {
        btn.classList.remove("active");
    });

    if (button) {
        button.classList.add("active");
    }

    if (sectionId === "profileSection") {
        loadProfile();
    }
}


// 2. LOAD DASHBOARD COUNTS

async function loadDashboard() {

    try {

        const response = await fetch("/api/dashboard");
        const data = await response.json();

        document.getElementById("total").textContent =
            data.total_ambulances;

        document.getElementById("available").textContent =
            data.available_ambulances;

        document.getElementById("busy").textContent =
            data.busy_ambulances;

        document.getElementById("maintenance").textContent =
            data.maintenance_ambulances;

    } catch (error) {
        console.error("Dashboard Error:", error);
    }
}


// 3. LOAD AMBULANCE LIST

async function loadAmbulances() {

    try {

        const response = await fetch("/api/ambulances");
        const ambulances = await response.json();

        const table = document.getElementById("ambulanceList");

        table.innerHTML = "";

        ambulances.forEach(ambulance => {

            const row = document.createElement("tr");

            const values = [
                ambulance.id,
                ambulance.vehicle_number,
                ambulance.driver_name,
                ambulance.zone,
                ambulance.status
            ];

            values.forEach(value => {

                const cell = document.createElement("td");
                cell.textContent = value;
                row.appendChild(cell);

            });

            const actionCell = document.createElement("td");

            const editButton = document.createElement("button");

            editButton.textContent = "Edit";
            editButton.type = "button";

            editButton.addEventListener("click", () => {
                editAmbulance(ambulance);
            });

            const deleteButton = document.createElement("button");

            deleteButton.textContent = "Delete";
            deleteButton.type = "button";
            deleteButton.style.background = "#d62828";
            deleteButton.style.marginLeft = "8px";

            deleteButton.addEventListener("click", () => {
                deleteAmbulance(ambulance.id);
            });

            actionCell.appendChild(editButton);
            actionCell.appendChild(deleteButton);

            row.appendChild(actionCell);
            table.appendChild(row);

        });

    } catch (error) {
        console.error("Ambulance Loading Error:", error);
    }
}


// 4. ADD NEW AMBULANCE

document.getElementById("ambulanceForm").addEventListener(
    "submit",
    async function(event) {

        event.preventDefault();

        const ambulanceData = {

            vehicle_number:
                document.getElementById("vehicle_number").value.trim(),

            driver_name:
                document.getElementById("driver_name").value.trim(),

            zone:
                document.getElementById("zone").value.trim(),

            status:
                document.getElementById("status").value

        };

        try {

            const response = await fetch("/api/ambulances", {

                method: "POST",

                headers: {
                    "Content-Type": "application/json"
                },

                body: JSON.stringify(ambulanceData)

            });

            const result = await response.json();

            const message = document.getElementById("message");

            if (response.ok) {

                message.textContent = result.message;
                message.style.color = "green";

                document.getElementById("ambulanceForm").reset();

                loadDashboard();
                loadAmbulances();

            } else {

                message.textContent = result.error;
                message.style.color = "red";

            }

        } catch (error) {
            console.error("Add Ambulance Error:", error);
        }

    }
);


// 5. EDIT AMBULANCE

async function editAmbulance(ambulance) {

    const driverName = prompt(
        "Enter Driver Name:",
        ambulance.driver_name
    );

    if (driverName === null) return;

    const zone = prompt("Enter Zone:", ambulance.zone);

    if (zone === null) return;

    const status = prompt(
        "Enter Status: Available, Busy or Maintenance",
        ambulance.status
    );

    if (status === null) return;

    const validStatuses = [
        "Available",
        "Busy",
        "Maintenance"
    ];

    const finalStatus = validStatuses.find(
        item => item.toLowerCase() === status.trim().toLowerCase()
    );

    if (!driverName.trim() || !zone.trim() || !finalStatus) {

        alert("Please enter valid details and status.");
        return;

    }

    try {

        const response = await fetch(
            `/api/ambulances/${ambulance.id}`,
            {
                method: "PUT",

                headers: {
                    "Content-Type": "application/json"
                },

                body: JSON.stringify({
                    driver_name: driverName.trim(),
                    zone: zone.trim(),
                    status: finalStatus
                })
            }
        );

        const result = await response.json();

        if (response.ok) {

            alert("Ambulance updated successfully!");

            loadDashboard();
            loadAmbulances();

        } else {
            alert(result.error || "Update failed.");
        }

    } catch (error) {
        alert("Unable to update ambulance.");
        console.error(error);
    }
}


// 6. DELETE AMBULANCE

async function deleteAmbulance(id) {

    if (!confirm("Are you sure you want to delete this ambulance?")) {
        return;
    }

    try {

        const response = await fetch(
            `/api/ambulances/${id}`,
            { method: "DELETE" }
        );

        const result = await response.json();

        if (response.ok) {

            alert("Ambulance deleted successfully!");

            loadDashboard();
            loadAmbulances();

        } else {
            alert(result.error || "Delete failed.");
        }

    } catch (error) {
        alert("Unable to delete ambulance.");
        console.error(error);
    }
}


// 7. ADD EMERGENCY REQUEST

document.getElementById("emergencyForm").addEventListener(
    "submit",
    async function(event) {

        event.preventDefault();

        const emergencyData = {

            patient_name:
                document.getElementById("patient_name").value.trim(),

            zone:
                document.getElementById("emergency_zone").value.trim(),

            emergency_type:
                document.getElementById("emergency_type").value,

            priority:
                document.getElementById("priority").value

        };

        const message = document.getElementById("emergencyMessage");

        try {

            const response = await fetch(
                "/api/emergency-requests",
                {
                    method: "POST",

                    headers: {
                        "Content-Type": "application/json"
                    },

                    body: JSON.stringify(emergencyData)
                }
            );

            const result = await response.json();

            if (response.ok) {

                message.textContent = result.message;
                message.style.color = "green";

                document.getElementById("emergencyForm").reset();

                loadEmergencyRequests();

            } else {

                message.textContent = result.error;
                message.style.color = "red";

            }

        } catch (error) {

            message.textContent = "Unable to add emergency request.";
            message.style.color = "red";

            console.error(error);

        }

    }
);


// 8. UPDATE EMERGENCY STATUS

async function updateEmergencyStatus(id, status) {

    try {

        const response = await fetch(
            `/api/emergency-requests/${id}`,
            {
                method: "PUT",

                headers: {
                    "Content-Type": "application/json"
                },

                body: JSON.stringify({ status: status })
            }
        );

        const result = await response.json();

        if (response.ok) {

            alert("Emergency request status updated successfully!");

            loadEmergencyRequests();
            loadAssignmentHistory();

        } else {
            alert(result.error || "Status update failed.");
        }

    } catch (error) {
        alert("Unable to update emergency status.");
        console.error(error);
    }
}


// 9. SMART AMBULANCE SUGGESTION

async function suggestAmbulance(id) {

    try {

        const response = await fetch(
            `/api/emergency-requests/${id}/suggest`
        );

        const result = await response.json();

        if (!response.ok) {
            alert(result.error || "Unable to suggest ambulance.");
            return;
        }

        const ambulances = result.suggested_ambulances || [];

        if (!Array.isArray(ambulances) || ambulances.length === 0) {
            alert("No available ambulances found for this request.");
            return;
        }

        let message = "AVAILABLE AMBULANCE SUGGESTIONS\n\n";

        ambulances.forEach(ambulance => {

            message +=
                "ID: " + ambulance.id +
                "\nVehicle: " + ambulance.vehicle_number +
                "\nDriver: " + ambulance.driver_name +
                "\nZone: " + ambulance.zone +
                "\n\n";

        });

        const selectedId = prompt(
            message + "Enter Ambulance ID to assign:"
        );

        if (selectedId === null) return;

        const selectedAmbulance = ambulances.find(
            ambulance => String(ambulance.id) === selectedId.trim()
        );

        if (!selectedAmbulance) {
            alert("Invalid Ambulance ID.");
            return;
        }

        const confirmAssignment = confirm(
            "Confirm simulated assignment?\n\n" +
            "Vehicle: " + selectedAmbulance.vehicle_number +
            "\nDriver: " + selectedAmbulance.driver_name
        );

        if (!confirmAssignment) return;

        await assignAmbulance(id, selectedAmbulance.id);

    } catch (error) {

        console.error("Suggestion Error:", error);
        alert("Unable to get ambulance suggestions.");

    }
}


// 10. ASSIGN AMBULANCE

async function assignAmbulance(requestId, ambulanceId) {

    try {

        const response = await fetch(
            `/api/emergency-requests/${requestId}/assign`,
            {
                method: "POST",

                headers: {
                    "Content-Type": "application/json"
                },

                body: JSON.stringify({
                    ambulance_id: ambulanceId
                })
            }
        );

        const result = await response.json();

        if (response.ok) {

            alert(result.message || "Ambulance assigned successfully!");

            loadDashboard();
            loadAmbulances();
            loadEmergencyRequests();
            loadAssignmentHistory();

        } else {
            alert(result.error || "Ambulance assignment failed.");
        }

    } catch (error) {

        console.error("Assignment Error:", error);
        alert("Unable to assign ambulance.");

    }
}


// 11. LOAD EMERGENCY REQUESTS

async function loadEmergencyRequests() {

    try {

        const response = await fetch("/api/emergency-requests");
        const requests = await response.json();

        const table = document.getElementById("emergencyList");

        table.innerHTML = "";

        requests.forEach(item => {

            const row = document.createElement("tr");

            const values = [
                item.id,
                item.patient_name,
                item.zone,
                item.emergency_type,
                item.priority
            ];

            values.forEach(value => {

                const cell = document.createElement("td");
                cell.textContent = value;
                row.appendChild(cell);

            });

            const statusCell = document.createElement("td");
            const statusSelect = document.createElement("select");

            ["Pending", "Assigned", "Completed"].forEach(status => {

                const option = document.createElement("option");

                option.value = status;
                option.textContent = status;
                option.selected = status === item.status;

                statusSelect.appendChild(option);

            });

            statusCell.appendChild(statusSelect);
            row.appendChild(statusCell);

            const actionCell = document.createElement("td");

            const updateButton = document.createElement("button");

            updateButton.textContent = "Update";
            updateButton.type = "button";

            updateButton.addEventListener("click", () => {
                updateEmergencyStatus(item.id, statusSelect.value);
            });

            const suggestButton = document.createElement("button");

            suggestButton.textContent = "Suggest Ambulance";
            suggestButton.type = "button";
            suggestButton.style.marginLeft = "8px";
            suggestButton.style.background = "#168aad";

            suggestButton.addEventListener("click", () => {
                suggestAmbulance(item.id);
            });

            actionCell.appendChild(updateButton);
            actionCell.appendChild(suggestButton);

            row.appendChild(actionCell);
            table.appendChild(row);

        });

    } catch (error) {
        console.error("Emergency Loading Error:", error);
    }
}


// 12. SHOW SELECTED HISTORY DETAILS

function showHistoryDetails(record) {

    showSection(
        "historySection",
        document.querySelector(
            '.sidebar-menu button[onclick*="historySection"]'
        )
    );

    const details = document.getElementById(
        "selectedHistoryDetails"
    );

    details.style.display = "block";
    details.innerHTML = "";

    const heading = document.createElement("h3");
    heading.textContent = "Emergency Request #" + record.request_id;

    details.appendChild(heading);

    const fields = [
        ["Patient Name", record.patient_name],
        ["Zone", record.zone],
        ["Emergency Type", record.emergency_type],
        ["Priority", record.priority],
        ["Ambulance Number", record.vehicle_number],
        ["Driver Name", record.driver_name],
        ["Status", record.status],
        ["Assigned At", record.assigned_at]
    ];

    fields.forEach(([label, value]) => {

        const paragraph = document.createElement("p");

        paragraph.style.marginTop = "12px";

        const strong = document.createElement("strong");
        strong.textContent = label + ": ";

        paragraph.appendChild(strong);
        paragraph.appendChild(
            document.createTextNode(value ?? "Not available")
        );

        details.appendChild(paragraph);

    });
}


// 13. LOAD ASSIGNMENT HISTORY + SIDEBAR HISTORY

async function loadAssignmentHistory() {

    const table = document.getElementById("assignmentHistoryList");
    const sidebarHistory = document.getElementById("recentHistoryList");

    if (!table || !sidebarHistory) return;

    try {

        const response = await fetch("/api/assignment-history");
        const records = await response.json();

        if (!response.ok) {
            throw new Error(records.error || "History loading failed.");
        }

        table.innerHTML = "";
        sidebarHistory.innerHTML = "";

        if (!Array.isArray(records) || records.length === 0) {

            const row = document.createElement("tr");
            const cell = document.createElement("td");

            cell.colSpan = 9;
            cell.textContent = "No assignment history available.";

            row.appendChild(cell);
            table.appendChild(row);

            sidebarHistory.textContent = "No recent history";

            return;

        }

        records.forEach(record => {

            const row = document.createElement("tr");

            const values = [
                record.request_id,
                record.patient_name,
                record.zone,
                record.emergency_type,
                record.priority,
                record.vehicle_number,
                record.driver_name,
                record.status,
                record.assigned_at || "Not available"
            ];

            values.forEach(value => {

                const cell = document.createElement("td");
                cell.textContent = value ?? "";

                row.appendChild(cell);

            });

            table.appendChild(row);

            const historyButton = document.createElement("button");

            historyButton.type = "button";

            historyButton.textContent =
                "🚨 Request #" + record.request_id +
                " - " + record.patient_name;

            historyButton.title = historyButton.textContent;

            historyButton.addEventListener("click", () => {
                showHistoryDetails(record);
            });

            sidebarHistory.appendChild(historyButton);

        });

    } catch (error) {

        console.error("Assignment History Error:", error);

        table.innerHTML = "";

        const row = document.createElement("tr");
        const cell = document.createElement("td");

        cell.colSpan = 9;
        cell.textContent = "Unable to load assignment history.";

        row.appendChild(cell);
        table.appendChild(row);

        sidebarHistory.textContent = "History unavailable";

    }
}


// 14. LOAD USER PROFILE

async function loadProfile() {

    const message = document.getElementById("profileMessage");

    try {

        message.textContent = "Loading profile...";
        message.style.color = "#64748b";

        const response = await fetch("/api/profile");
        const user = await response.json();

        if (!response.ok) {
            throw new Error(user.error || "Unable to load profile.");
        }

        document.getElementById("profileName").value =
            user.name || "";

        document.getElementById("profileEmail").value =
            user.email || "";

        document.getElementById("profileHeading").textContent =
            user.name || "My Account";

        message.textContent = "";

    } catch (error) {

        message.textContent = error.message;
        message.style.color = "red";

        console.error("Profile Loading Error:", error);

    }
}


// 15. UPDATE USER PROFILE

document.getElementById("profileForm").addEventListener(
    "submit",
    async function(event) {

        event.preventDefault();

        const name = document.getElementById("profileName").value.trim();
        const email = document.getElementById("profileEmail").value.trim();

        const message = document.getElementById("profileMessage");

        if (!name || !email) {

            message.textContent = "Please enter name and email.";
            message.style.color = "red";

            return;

        }

        try {

            message.textContent = "Saving profile...";
            message.style.color = "#64748b";

            const response = await fetch("/api/profile", {

                method: "PUT",

                headers: {
                    "Content-Type": "application/json"
                },

                body: JSON.stringify({
                    name: name,
                    email: email
                })

            });

            const result = await response.json();

            if (response.ok) {

                message.textContent =
                    result.message || "Profile updated successfully!";

                message.style.color = "green";

                document.getElementById("profileHeading").textContent =
                    result.name;

                const welcomeText = document.querySelector(".user-bar span");

                if (welcomeText) {
                    welcomeText.textContent =
                        "Welcome, " + result.name + "!";
                }

            } else {

                message.textContent =
                    result.error || "Profile update failed.";

                message.style.color = "red";

            }

        } catch (error) {

            message.textContent = "Unable to save profile.";
            message.style.color = "red";

            console.error("Profile Update Error:", error);

        }

    }
);


// 16. DRAW DYNAMIC DEMAND BAR CHART

function drawDemandChart(predictions) {

    const chart = document.getElementById("demandChart");

    if (!chart) return;

    chart.innerHTML = "";

    const entries = Object.entries(predictions);

    if (entries.length === 0) {

        chart.textContent = "No prediction data available.";
        return;

    }

    const colors = [
        "#4776E6",
        "#20BF8F",
        "#FF9F43",
        "#8E63CE"
    ];

    const maxDemand = Math.max(
        ...entries.map(([zone, demand]) => Number(demand)),
        1
    );

    entries.forEach(([zone, demand], index) => {

        const value = Number(demand);

        const row = document.createElement("div");

        row.style.marginBottom = "25px";

        const heading = document.createElement("div");

        heading.style.display = "flex";
        heading.style.justifyContent = "space-between";
        heading.style.alignItems = "center";
        heading.style.marginBottom = "8px";
        heading.style.fontWeight = "bold";

        const zoneName = document.createElement("span");
        zoneName.textContent = zone;

        const demandValue = document.createElement("span");
        demandValue.textContent = value + " predicted";

        heading.appendChild(zoneName);
        heading.appendChild(demandValue);

        const track = document.createElement("div");

        track.style.width = "100%";
        track.style.height = "24px";
        track.style.background = "#e8edf5";
        track.style.borderRadius = "20px";
        track.style.overflow = "hidden";

        const bar = document.createElement("div");

        const percentage = (value / maxDemand) * 100;

        bar.style.width = percentage + "%";
        bar.style.height = "100%";
        bar.style.background = colors[index % colors.length];
        bar.style.borderRadius = "20px";
        bar.style.transition = "width 0.8s ease";

        track.appendChild(bar);

        row.appendChild(heading);
        row.appendChild(track);

        chart.appendChild(row);

    });

    const note = document.createElement("p");

    note.textContent =
        "Higher bar length indicates higher predicted demand.";

    note.style.marginTop = "15px";
    note.style.color = "#64748b";
    note.style.fontSize = "13px";

    chart.appendChild(note);

}


// 17. AI EMERGENCY DEMAND PREDICTION

const predictionForm = document.getElementById("predictionForm");

if (predictionForm) {

    predictionForm.addEventListener(
        "submit",
        async function(event) {

            event.preventDefault();

            const zone =
                document.getElementById("predictionZone").value;

            const hour =
                document.getElementById("predictionHour").value;

            const weekend =
                document.getElementById("predictionWeekend").value;

            const message =
                document.getElementById("predictionMessage");

            const results =
                document.getElementById("predictionResults");

            message.textContent = "Generating AI demand prediction...";
            message.style.color = "#64748b";

            results.innerHTML = "";

            const chart = document.getElementById("demandChart");

            if (chart) {
                chart.innerHTML = "";
            }

            try {

                let url =
                    `/api/demand-prediction?hour=${encodeURIComponent(hour)}&weekend=${encodeURIComponent(weekend)}`;

                if (zone !== "all") {
                    url += `&zone=${encodeURIComponent(zone)}`;
                }

                const response = await fetch(url);
                const data = await response.json();

                if (!response.ok) {
                    throw new Error(
                        data.error || "Prediction failed."
                    );
                }

                message.textContent =
                    "AI prediction generated successfully!";

                message.style.color = "green";

                Object.entries(data.predictions).forEach(
                    ([zoneName, demand]) => {

                        const card = document.createElement("div");

                        card.className = "stat-card";

                        const heading = document.createElement("h3");
                        heading.textContent = zoneName;

                        const value = document.createElement("h2");
                        value.textContent = demand;

                        const description = document.createElement("p");

                        description.textContent =
                            "Predicted Emergency Demand";

                        card.appendChild(heading);
                        card.appendChild(value);
                        card.appendChild(description);

                        results.appendChild(card);

                    }
                );

                // UPDATE BAR CHART

                drawDemandChart(data.predictions);

            } catch (error) {

                message.textContent = error.message;
                message.style.color = "red";

                console.error("Demand Prediction Error:", error);

            }

        }
    );

}


// 18. INITIAL LOAD

document.addEventListener("DOMContentLoaded", function() {

    showSection(
        "dashboardSection",
        document.querySelector(".sidebar-menu button")
    );

    loadDashboard();
    loadAmbulances();
    loadEmergencyRequests();
    loadAssignmentHistory();

});
