(function (root, factory) {
  const value = factory();
  root.WFCValidator = value;
  if (typeof module === "object" && module.exports) module.exports = value;
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  const isObject = value => value && typeof value === "object" && !Array.isArray(value);
  const valueAt = (payload, path) => path.split(".").reduce((value, key) => value?.[key], payload.sections);
  const routes = Object.freeze({
    general_fund_999: Object.freeze({ schema: 1, mapping: "general-fund-999-v1", funding: "999", template: "master_999",
      sections: ["application", "identity", "contact", "address", "demographics", "additional", "education", "employment", "income_benefits"] }),
    general_fund_201: Object.freeze({ schema: 2, mapping: "wioa-201-v1", funding: "201", template: "master_201",
      applicationType: "Adult Application",
      sections: ["application", "identity", "contact", "address", "demographics", "citizenship", "disability", "farmworker", "veteran", "employment", "layoff", "education", "barriers", "benefits", "income", "participation"] }),
    general_fund_501: Object.freeze({ schema: 2, mapping: "wioa-501-v1", funding: "501", template: "master_201",
      applicationType: "Dislocated Worker Application",
      sections: ["application", "identity", "contact", "address", "demographics", "citizenship", "disability", "farmworker", "veteran", "employment", "layoff", "education", "barriers", "benefits", "income", "participation"] })
  });
  const enums999 = Object.freeze({
    "address.homeless": ["Yes", "No", "Declined/Not stated"],
    "demographics.primary_language": ["Chinese - Cantonese", "Chinese - Mandarin", "English", "Filipino", "Russian", "Spanish", "Vietnamese", "Other Language. Please Specify"],
    "demographics.gender": ["Female", "Male", "Genderqueer/Gender Non-binary", "Trans Female", "Trans Male", "Not Listed. Please specify"],
    "demographics.sexual_orientation": ["Bisexual", "Gay/Lesbian/Same-Gender-Loving", "Questioning/Unsure", "Straight/Heterosexual", "Not Listed. Please specify", "Decline to Answer"],
    "education.school_status": ["In School, High School", "In School, Alternative School", "In School, Postsecondary School", "Not in School, High School Graduate or Equivalent", "Not in School, High School Dropout"],
    "education.highest_degree": ["No School Grades Completed", "1st Grade", "2nd Grade", "3rd Grade", "4th Grade", "5th Grade", "6th Grade", "7th Grade", "8th Grade", "9th Grade", "10th Grade", "11th Grade", "12th Grade", "12th Grade - No Diploma", "High School Diploma", "GED or Equivalent", "Post-Secondary Technical or Vocational Certificate", "Certificate of Attendance/Completion", "Some College, No Degree", "Associate's Degree (AA,AS)", "Bachelor's Degree (BA, BS)", "Degree Beyond a Bachelor's Degree (MA, MS, PhD)"],
    "employment.status": ["Working Full Time", "Working Part Time", "Not Working", "Never Worked", "Other (such as working as a contractor or temporary employee)"],
    "employment.seeking_full_time_if_part_time": ["Yes", "No", "Not Applicable"]
  });
  const yesNo999 = ["additional.military_veteran", "additional.difficulty_understanding_english", "additional.criminal_justice_contact", "additional.disability", "additional.foster_care", "additional.single_parent"];
  const arrays999 = Object.freeze({
    "demographics.race_ethnicity": ["American Indian or Alaskan Native", "Asian", "Black or African American", "Hispanic, Latino, or Spanish", "Middle Eastern or Northern African", "Native Hawaiian or Other Pacific Islander", "White"],
    "income_benefits.public_benefits": ["CalFresh", "CalWorks", "Other Cash Assistance Program", "Medi-Cal", "Social Security Disability Insurance (SSDI)", "Supplemental Security Income (SSI)", "None Selected"]
  });

  function validate(payload) {
    if (payload?.format === "workforce-central-restart") {
      const restart = typeof WFCRestart !== "undefined" ? WFCRestart : (typeof require === "function" ? require("../restart.js") : null);
      return restart ? restart.validate(payload) : ["Restart capture support is unavailable."];
    }
    const errors = [];
    if (!isObject(payload)) return ["The selected file must contain a JSON object."];
    if (payload.format !== "workforce-central-autofill") errors.push("Unrecognized export format.");
    const route = routes[payload.target?.filing_type];
    if (!route) errors.push("Unsupported Workforce Central filing type.");
    if (route && payload.schema_version !== route.schema) errors.push(`Unsupported schema version for ${payload.target.filing_type}.`);
    if (route && payload.mapping_version !== route.mapping) errors.push(`Unsupported mapping version for ${payload.target.filing_type}.`);
    if (!isObject(payload.target) || payload.target.site !== "wfc.ajwi.com") errors.push("Wrong target site.");
    if (route && (!isObject(payload.enrollment) || payload.enrollment.funding !== route.funding)) errors.push(`Funding must be ${route.funding}.`);
    if (route && (!isObject(payload.source) || payload.source.template_key !== route.template)) errors.push(`Source must be ${route.template}.`);
    if (!Number.isInteger(payload.source?.revision) || payload.source.revision < 1) errors.push("A saved source revision is required.");
    if (!isObject(payload.client) || typeof payload.client.display_name !== "string") errors.push("Client identity is missing.");
    if (!isObject(payload.sections)) errors.push("Export sections are missing.");
    if (!Array.isArray(payload.issues)) errors.push("Export issues are missing.");
    if (route && isObject(payload.sections)) {
      for (const section of route.sections) if (!isObject(payload.sections[section])) errors.push(`Section ${section} is missing or invalid.`);
      const datePattern = /^\d{4}-\d{2}-\d{2}$/;
      for (const [section, values] of Object.entries(payload.sections)) {
        if (!isObject(values)) continue;
        for (const [key, value] of Object.entries(values)) {
          if ((key === "application_date" || key === "date_of_birth" || key.endsWith("_date"))
              && value != null && value !== "" && !datePattern.test(value)) {
            errors.push(`${section}.${key} must use YYYY-MM-DD.`);
          }
        }
      }
      const ssn = valueAt(payload, "identity.ssn");
      if (ssn != null && ssn !== "" && !/^\d{3}-\d{2}-\d{4}$/.test(ssn)) errors.push("identity.ssn has an invalid format.");
    }
    if (route === routes.general_fund_999 && isObject(payload.sections)) {
      const allEnums = { ...enums999 };
      for (const path of yesNo999) allEnums[path] = ["Yes", "No", "Declined/Not stated"];
      for (const [path, allowed] of Object.entries(allEnums)) {
        const value = valueAt(payload, path);
        if (value != null && value !== "" && !allowed.includes(value)) errors.push(`${path} has an unsupported value.`);
      }
      for (const [path, allowed] of Object.entries(arrays999)) {
        const value = valueAt(payload, path);
        if (value == null) continue;
        if (!Array.isArray(value) || value.some(item => typeof item !== "string" || !allowed.includes(item)) || new Set(value).size !== value.length) {
          errors.push(`${path} has unsupported or duplicate values.`);
        }
      }
      const benefits = valueAt(payload, "income_benefits.public_benefits");
      if (Array.isArray(benefits) && benefits.includes("None Selected") && benefits.length > 1) errors.push("None Selected cannot be combined with another public benefit.");
    }
    if ([routes.general_fund_201, routes.general_fund_501].includes(route) && isObject(payload.sections)) {
      if (valueAt(payload, "application.application_type") !== route.applicationType) {
        errors.push(`${route.funding} autofill requires ${route.applicationType}.`);
      }
      for (const path of ["demographics.races", "demographics.ethnicities", "disability.categories"]) {
        const value = valueAt(payload, path);
        if (value != null && (!Array.isArray(value) || value.some(item => typeof item !== "string") || new Set(value).size !== value.length)) {
          errors.push(`${path} must contain unique strings.`);
        }
      }
    }
    if (Array.isArray(payload.issues) && payload.issues.some(issue => !isObject(issue) || !["blocking", "manual", "info"].includes(issue.severity) || typeof issue.code !== "string" || typeof issue.field !== "string" || typeof issue.message !== "string")) errors.push("One or more export issues are invalid.");
    return errors;
  }
  return Object.freeze({ validate });
});
