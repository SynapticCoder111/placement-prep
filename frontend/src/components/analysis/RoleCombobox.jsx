import { useCallback, useEffect, useId, useMemo, useRef, useState } from "react";
import {
  CUSTOM_ROLE_LABEL,
  CUSTOM_ROLE_OPTION,
  NO_ROLE_LABEL,
  ROLE_GROUPS,
  ROLE_OPTIONS,
} from "../../constants/roles";

function slugify(value) {
  return String(value || "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

function optionId(listboxId, option) {
  return `${listboxId}-${option.type === "custom" ? "custom" : slugify(option.value)}`;
}

export default function RoleCombobox({
  id,
  label = "Target role",
  value,
  customRole = "",
  onChange,
  disabled = false,
}) {
  const listboxId = useId();
  const labelId = `${id}-label`;
  const rootRef = useRef(null);
  const triggerRef = useRef(null);
  const searchRef = useRef(null);
  const scrollRef = useRef(null);
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [activeIndex, setActiveIndex] = useState(0);

  const selectedLabel =
    value === CUSTOM_ROLE_OPTION
      ? customRole.trim() || "Custom role"
      : value || "";

  const visibleGroups = useMemo(() => {
    const normalized = query.trim().toLowerCase();

    return ROLE_GROUPS.map((group) => ({
      ...group,
      roles: group.roles.filter((role) =>
        role.toLowerCase().includes(normalized)
      ),
    })).filter((group) => group.roles.length > 0);
  }, [query]);

  const flatOptions = useMemo(
    () => [
      ...visibleGroups.flatMap((group) =>
        group.roles.map((role) => ({
          type: "role",
          value: role,
          label: role,
        }))
      ),
      { type: "custom", value: CUSTOM_ROLE_OPTION, label: CUSTOM_ROLE_LABEL },
    ],
    [visibleGroups]
  );

  const activeOption = open ? flatOptions[activeIndex] : null;
  const activeOptionId = activeOption
    ? optionId(listboxId, activeOption)
    : undefined;

  const closeDropdown = useCallback((returnFocus = false) => {
    setOpen(false);
    setQuery("");

    if (returnFocus) {
      triggerRef.current?.focus();
    }
  }, []);

  const openDropdown = useCallback(() => {
    if (disabled) return;

    const selectedIndex =
      value === CUSTOM_ROLE_OPTION
        ? ROLE_OPTIONS.length
        : ROLE_OPTIONS.indexOf(value);

    setOpen(true);
    setQuery("");
    setActiveIndex(selectedIndex >= 0 ? selectedIndex : 0);
  }, [disabled, value]);

  useEffect(() => {
    if (!open) return;

    searchRef.current?.focus();
  }, [open]);

  useEffect(() => {
    if (!open) return undefined;

    function handlePointerDown(event) {
      if (!rootRef.current?.contains(event.target)) {
        closeDropdown(false);
      }
    }

    document.addEventListener("pointerdown", handlePointerDown);
    return () => document.removeEventListener("pointerdown", handlePointerDown);
  }, [open, closeDropdown]);

  useEffect(() => {
    if (!open) return;

    const option = flatOptions[activeIndex];
    if (!option) return;

    const element = document.getElementById(optionId(listboxId, option));
    if (element && scrollRef.current?.contains(element)) {
      element.scrollIntoView({ block: "nearest" });
    }
  }, [open, activeIndex, flatOptions, listboxId]);

  function selectOption(option) {
    if (option.type === "custom") {
      onChange?.(CUSTOM_ROLE_OPTION, query.trim() || customRole.trim());
    } else {
      onChange?.(option.value, "");
    }

    closeDropdown(true);
  }

  function handleTriggerKeyDown(event) {
    if (disabled) return;

    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      openDropdown();
    } else if (event.key === "Escape" && open) {
      event.preventDefault();
      closeDropdown(true);
    }
  }

  function handleSearchKeyDown(event) {
    if (event.key === "ArrowDown") {
      event.preventDefault();
      setActiveIndex((current) =>
        Math.min(flatOptions.length - 1, current + 1)
      );
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      setActiveIndex((current) => Math.max(0, current - 1));
    } else if (event.key === "Home") {
      event.preventDefault();
      setActiveIndex(0);
    } else if (event.key === "End") {
      event.preventDefault();
      setActiveIndex(flatOptions.length - 1);
    } else if (event.key === "Enter") {
      event.preventDefault();
      const option = flatOptions[activeIndex];
      if (option) selectOption(option);
    } else if (event.key === "Escape") {
      event.preventDefault();
      closeDropdown(true);
    } else if (event.key === "Tab") {
      event.preventDefault();
      closeDropdown(true);
    }
  }

  return (
    <div ref={rootRef} className="relative">
      <label id={labelId} htmlFor={id} className="label">
        {label}
      </label>

      <button
        ref={triggerRef}
        id={id}
        type="button"
        aria-labelledby={labelId}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={listboxId}
        disabled={disabled}
        onClick={() => (open ? closeDropdown(true) : openDropdown())}
        onKeyDown={handleTriggerKeyDown}
        className="input flex w-full cursor-pointer items-center justify-between gap-3 text-left disabled:cursor-not-allowed"
      >
        <span className={selectedLabel ? "" : "text-subtle"}>
          {selectedLabel || NO_ROLE_LABEL}
        </span>
        <span aria-hidden="true" className="text-[10px] leading-none text-muted">
          ▾
        </span>
      </button>

      {open && (
        <div className="absolute left-0 right-0 z-50 mt-1 border border-app bg-[var(--surface)]">
          <div className="border-b border-app p-2">
            <input
              ref={searchRef}
              type="text"
              role="combobox"
              aria-label="Search target roles"
              aria-autocomplete="list"
              aria-expanded="true"
              aria-controls={listboxId}
              aria-activedescendant={activeOptionId}
              autoComplete="off"
              spellCheck={false}
              value={query}
              onChange={(event) => {
                setQuery(event.target.value);
                setActiveIndex(0);
              }}
              onKeyDown={handleSearchKeyDown}
              placeholder="Search roles..."
              className="input"
            />
          </div>

          <div
            id={listboxId}
            role="listbox"
            aria-labelledby={labelId}
            className="bg-[var(--surface)]"
          >
            <div
              ref={scrollRef}
              role="presentation"
              className="max-h-[min(20rem,60vh)] overflow-y-auto p-1"
            >
              {visibleGroups.map((group) => {
                const groupId = `${listboxId}-group-${slugify(group.label)}`;

                return (
                  <div
                    key={group.label}
                    role="group"
                    aria-labelledby={groupId}
                    className="pb-1"
                  >
                    <div id={groupId} className="caption px-2 pb-1 pt-2">
                      {group.label}
                    </div>

                    {group.roles.map((role) => {
                      const option = { type: "role", value: role, label: role };
                      const index = flatOptions.findIndex(
                        (item) => item.type === "role" && item.value === role
                      );
                      const isActive = index === activeIndex;
                      const isSelected = value === role;

                      return (
                        <div
                          key={role}
                          id={optionId(listboxId, option)}
                          role="option"
                          aria-selected={isSelected}
                          onMouseDown={(event) => event.preventDefault()}
                          onMouseEnter={() => setActiveIndex(index)}
                          onClick={() => selectOption(option)}
                          className={`flex cursor-pointer items-center justify-between gap-3 px-2 py-2 text-sm ${
                            isActive
                              ? "bg-[var(--surface-2)] text-app"
                              : "text-muted hover:bg-[var(--surface-2)] hover:text-app"
                          }`}
                        >
                          <span className={isSelected ? "font-semibold" : ""}>
                            {role}
                          </span>
                          {isSelected && (
                            <span className="text-[10px] font-semibold uppercase tracking-[0.12em] text-accent">
                              Selected
                            </span>
                          )}
                        </div>
                      );
                    })}
                  </div>
                );
              })}

              {visibleGroups.length === 0 && (
                <p className="px-2 py-3 text-xs leading-5 text-muted">
                  No preset roles match. Choose the custom option below.
                </p>
              )}
            </div>

            <div className="border-t border-app p-1">
              <div
                id={optionId(listboxId, {
                  type: "custom",
                  value: CUSTOM_ROLE_OPTION,
                })}
                role="option"
                aria-selected={value === CUSTOM_ROLE_OPTION}
                onMouseDown={(event) => event.preventDefault()}
                onMouseEnter={() =>
                  setActiveIndex(flatOptions.length - 1)
                }
                onClick={() =>
                  selectOption({
                    type: "custom",
                    value: CUSTOM_ROLE_OPTION,
                    label: CUSTOM_ROLE_LABEL,
                  })
                }
                className={`flex cursor-pointer items-center justify-between gap-3 px-2 py-2 text-sm ${
                  activeIndex === flatOptions.length - 1
                    ? "bg-[var(--surface-2)] text-app"
                    : "text-muted hover:bg-[var(--surface-2)] hover:text-app"
                }`}
              >
                <span
                  className={
                    value === CUSTOM_ROLE_OPTION ? "font-semibold" : ""
                  }
                >
                  {CUSTOM_ROLE_LABEL}
                </span>
                {value === CUSTOM_ROLE_OPTION && (
                  <span className="text-[10px] font-semibold uppercase tracking-[0.12em] text-accent">
                    Selected
                  </span>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
