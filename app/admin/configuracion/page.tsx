"use client";

import React, { useEffect, useRef, useState } from "react";
import { Upload, Plus, Eye, EyeOff, KeyRound, Trash2, Loader2 } from "lucide-react";
import {
  useAdminCatalog,
  AdminPageHeader,
  AdminTabs,
  AdminToggle,
  AdminDrawer,
  AutoResizeTextarea,
  ConfirmDeleteModal,
  AdminStoreConfig,
} from "@/frontend/context/AdminCatalogContext";
import {
  money,
  calculateTransferPrice,
  StorePromotionConfig,
  getStoredPromotionConfig,
  saveStoredPromotionConfig,
} from "@/frontend/utils/store";
import { DATA_SOURCE } from "@/frontend/services/storeData";
import {
  ApiPanelUser,
  createPanelUserApi,
  fetchPanelUsersApi,
  revokePanelUserApi,
  updatePanelUserApi,
  uploadImageDirectlyToCloudinary,
} from "@/frontend/services/adminApi";
import { toSafeImageSrc } from "@/frontend/utils/safeUrl";

type ConfigTabId = "tienda" | "inicio" | "envios-pagos" | "usuarios";

// Formatea número local argentino quitando 549 para mostrarlo limpio al usuario
function toLocalWhatsAppInput(raw: string): string {
  const digits = raw.replace(/\D/g, "");
  if (digits.startsWith("549")) return digits.slice(3);
  if (digits.startsWith("54")) return digits.slice(2);
  return digits;
}

function toFullWhatsAppDigits(localInput: string): string {
  const clean = localInput.replace(/\D/g, "").replace(/^0+/, "");
  if (!clean) return "";
  return clean.startsWith("549") ? clean : `549${clean}`;
}

export default function TiendaConfigPage() {
  const { storeConfig, isHydrated, saveStoreConfig, showToast } = useAdminCatalog();

  const [activeTab, setActiveTab] = useState<ConfigTabId>("tienda");
  const [formData, setFormData] = useState<AdminStoreConfig>(() => storeConfig);
  const [promoConfig, setPromoConfig] = useState<StorePromotionConfig>(() =>
    getStoredPromotionConfig(),
  );
  const [whatsappLocal, setWhatsappLocal] = useState<string>(() =>
    toLocalWhatsAppInput(storeConfig.whatsapp),
  );
  const [whatsappError, setWhatsappError] = useState("");
  const [isSaving, setIsSaving] = useState(false);
  const syncedRemoteRef = useRef(false);

  // Sync form state once remote SiteConfig finishes hydrating from PostgreSQL.
  useEffect(() => {
    if (!isHydrated || syncedRemoteRef.current) return;
    syncedRemoteRef.current = true;
    setFormData(storeConfig);
    setWhatsappLocal(toLocalWhatsAppInput(storeConfig.whatsapp));
    setPromoConfig(getStoredPromotionConfig());
  }, [isHydrated, storeConfig]);

  // Gestión de usuarios del panel (PostgreSQL: exclusivo SUPER_ADMIN)
  const [panelUsers, setPanelUsers] = useState<ApiPanelUser[]>([]);
  const [currentUserId, setCurrentUserId] = useState<string>("");
  const [canManageUsers, setCanManageUsers] = useState<boolean>(DATA_SOURCE !== "api");
  const [uploadingImageField, setUploadingImageField] = useState<string | null>(null);
  const [imageUploadError, setImageUploadError] = useState<string>("");
  const [userDrawerOpen, setUserDrawerOpen] = useState(false);
  const [editingUser, setEditingUser] = useState<ApiPanelUser | null>(null);
  const [userName, setUserName] = useState("");
  const [userEmail, setUserEmail] = useState("");
  const [userPassword, setUserPassword] = useState("");
  const [showUserPassword, setShowUserPassword] = useState(false);
  const [isChangingUserPassword, setIsChangingUserPassword] = useState(false);
  const [userRol, setUserRol] = useState<"ADMIN" | "SUPER_ADMIN">("ADMIN");
  const [userError, setUserError] = useState("");
  const [isSavingUser, setIsSavingUser] = useState(false);
  const [confirmDeleteUser, setConfirmDeleteUser] = useState(false);

  const loadPanelUsers = async () => {
    if (DATA_SOURCE !== "api") return;
    try {
      const data = await fetchPanelUsersApi();
      setPanelUsers(data.users);
      setCurrentUserId(data.currentUserId);
      setCanManageUsers(data.canManageUsers);
    } catch {
      // Non-SUPER_ADMIN users receive 403 and must not see the Users tab.
      setCanManageUsers(false);
      setPanelUsers([]);
    }
  };

  useEffect(() => {
    if (DATA_SOURCE !== "api") return;
    let cancelled = false;
    fetchPanelUsersApi()
      .then((data) => {
        if (cancelled) return;
        setPanelUsers(data.users);
        setCurrentUserId(data.currentUserId);
        setCanManageUsers(data.canManageUsers);
      })
      .catch(() => {
        if (cancelled) return;
        setCanManageUsers(false);
        setPanelUsers([]);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const readOrUploadStoreImage = async (file: File, fieldKey: string): Promise<string | null> => {
    setImageUploadError("");
    if (DATA_SOURCE === "api") {
      setUploadingImageField(fieldKey);
      try {
        const uploaded = await uploadImageDirectlyToCloudinary(file, "store");
        return uploaded.url;
      } catch (error) {
        setImageUploadError(
          error instanceof Error ? error.message : "No se pudo subir la imagen a Cloudinary.",
        );
        return null;
      } finally {
        setUploadingImageField(null);
      }
    }

    return new Promise((resolve) => {
      const reader = new FileReader();
      reader.onload = () => resolve(typeof reader.result === "string" ? reader.result : null);
      reader.onerror = () => resolve(null);
      reader.readAsDataURL(file);
    });
  };

  const handleLogoFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    const url = await readOrUploadStoreImage(file, "logo");
    if (url) {
      setFormData((prev) => ({ ...prev, logoUrl: url }));
    }
  };

  const handleStorePhotoFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    const url = await readOrUploadStoreImage(file, "storePhoto");
    if (url) {
      setFormData((prev) => ({
        ...prev,
        home: { ...prev.home, nuestraTiendaFotoUrl: url },
      }));
    }
  };

  const currentHeroPhotos =
    formData.home.heroFotos && formData.home.heroFotos.length > 0
      ? formData.home.heroFotos
      : formData.home.heroFotoUrl
        ? [formData.home.heroFotoUrl]
        : ["/banners/hero-1.jpg"];

  const setHeroPhotos = (nextPhotos: string[]) => {
    const cleaned = nextPhotos.filter(Boolean);
    setFormData((prev) => ({
      ...prev,
      home: {
        ...prev.home,
        heroFotos: cleaned,
        heroFotoUrl: cleaned[0] || "",
      },
    }));
  };

  const handleAddHeroPhotoFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    const url = await readOrUploadStoreImage(file, "hero");
    if (url) {
      setHeroPhotos([...currentHeroPhotos, url]);
    }
  };

  const handleTogglePresetHeroPhoto = (url: string) => {
    if (currentHeroPhotos.includes(url)) {
      if (currentHeroPhotos.length === 1) return;
      setHeroPhotos(currentHeroPhotos.filter((item) => item !== url));
      return;
    }
    setHeroPhotos([...currentHeroPhotos, url]);
  };

  const handleRemoveHeroPhoto = (index: number) => {
    setHeroPhotos(currentHeroPhotos.filter((_, idx) => idx !== index));
  };

  const handleWhatsappChange = (value: string) => {
    const digitsOnly = value.replace(/\D/g, "");
    setWhatsappLocal(digitsOnly);
    if (digitsOnly.length < 8) {
      setWhatsappError("Ingresá un número válido con código de área (ej: 3442334343).");
    } else {
      setWhatsappError("");
    }
    setFormData((prev) => ({ ...prev, whatsapp: toFullWhatsAppDigits(digitsOnly) }));
  };

  const handleTogglePaymentMethod = (id: string, habilitado: boolean) => {
    setFormData((prev) => ({
      ...prev,
      mediosPago: prev.mediosPago.map((m) => (m.id === id ? { ...m, habilitado } : m)),
    }));
  };

  const openCreateUser = () => {
    setEditingUser(null);
    setUserName("");
    setUserEmail("");
    setUserPassword("");
    setShowUserPassword(false);
    setIsChangingUserPassword(true);
    setUserRol("ADMIN");
    setUserError("");
    setUserDrawerOpen(true);
  };

  const openEditUser = (user: ApiPanelUser) => {
    setEditingUser(user);
    setUserName(user.name || "");
    setUserEmail(user.email || "");
    setUserPassword("");
    setShowUserPassword(false);
    setIsChangingUserPassword(false);
    setUserRol(user.role === "SUPER_ADMIN" ? "SUPER_ADMIN" : "ADMIN");
    setUserError("");
    setUserDrawerOpen(true);
  };

  const handleSaveUser = async (e: React.FormEvent) => {
    e.preventDefault();
    setUserError("");
    if (!userName.trim() || !userEmail.trim()) return;

    const nextPassword = editingUser && !isChangingUserPassword ? "" : userPassword;

    if (!editingUser && nextPassword.length < 8) {
      setUserError("Ingresá una contraseña inicial de al menos 8 caracteres.");
      return;
    }
    if (
      editingUser &&
      isChangingUserPassword &&
      nextPassword.length > 0 &&
      nextPassword.length < 8
    ) {
      setUserError("Ingresá una nueva contraseña de al menos 8 caracteres.");
      return;
    }

    setIsSavingUser(true);
    try {
      if (editingUser) {
        await updatePanelUserApi(editingUser.id, {
          name: userName.trim(),
          role: userRol,
          ...(nextPassword ? { password: nextPassword } : {}),
        });
        showToast("Usuario del panel actualizado");
      } else {
        await createPanelUserApi({
          name: userName.trim(),
          email: userEmail.trim().toLowerCase(),
          role: userRol,
          password: nextPassword,
        });
        showToast("Usuario agregado al panel");
      }
      await loadPanelUsers();
      setUserDrawerOpen(false);
    } catch (error) {
      setUserError(error instanceof Error ? error.message : "No se pudo guardar el usuario.");
    } finally {
      setIsSavingUser(false);
    }
  };

  const canRevokeUser = (user: ApiPanelUser) => {
    if (!canManageUsers) return false;
    if (user.id === currentUserId) return false;
    return true;
  };

  const handleDeleteUser = async () => {
    if (!editingUser) return;
    if (!canRevokeUser(editingUser)) {
      showToast("No podés quitar el acceso de tu propia cuenta.", "warning");
      setConfirmDeleteUser(false);
      return;
    }
    try {
      await revokePanelUserApi(editingUser.id);
      await loadPanelUsers();
      setConfirmDeleteUser(false);
      setUserDrawerOpen(false);
      showToast("Acceso al panel revocado");
    } catch (error) {
      showToast(error instanceof Error ? error.message : "No se pudo revocar el acceso", "warning");
      setConfirmDeleteUser(false);
    }
  };

  const handleSubmit = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (whatsappLocal.length < 8) {
      setWhatsappError("Ingresá un número válido de WhatsApp para recibir los pedidos.");
      setActiveTab("tienda");
      return;
    }
    setIsSaving(true);
    try {
      saveStoredPromotionConfig(promoConfig);
      await saveStoreConfig(formData, promoConfig);
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="min-h-full pb-28">
      <AdminPageHeader title="Configuración" />

      <div className="px-6 sm:px-8 max-w-4xl mx-auto">
        <AdminTabs
          activeTab={activeTab}
          onChange={(id) => setActiveTab(id as ConfigTabId)}
          tabs={[
            { id: "tienda", label: "Datos de la tienda" },
            { id: "inicio", label: "Página de inicio" },
            { id: "envios-pagos", label: "Envíos y pagos" },
            ...(canManageUsers ? [{ id: "usuarios", label: "Usuarios del panel" }] : []),
          ]}
        />

        {imageUploadError && (
          <div className="mb-4 p-3 rounded-md bg-red-50 border border-red-200 text-xs text-red-700">
            {imageUploadError}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-6">
          {/* ============================================================== */}
          {/* PESTAÑA 1: DATOS DE LA TIENDA                                  */}
          {/* ============================================================== */}
          {activeTab === "tienda" && (
            <div className="space-y-6">
              {/* Destacado: WhatsApp para recibir pedidos (G.2) */}
              <div className="bg-white rounded-lg border border-slate-200 p-6 space-y-3">
                <label className="block text-sm font-semibold text-slate-900">
                  WhatsApp para recibir los pedidos *
                </label>
                <div className="flex items-stretch max-w-md">
                  <span className="inline-flex items-center px-3.5 rounded-l-md border border-r-0 border-slate-300 bg-slate-100 text-sm font-medium text-slate-600 select-none">
                    +54 9
                  </span>
                  <input
                    type="tel"
                    value={whatsappLocal}
                    onChange={(e) => handleWhatsappChange(e.target.value)}
                    placeholder="3442334343"
                    className="flex-1 px-3.5 py-2 rounded-r-md border border-slate-300 text-sm text-slate-900 focus:border-[#0f172a] outline-none"
                  />
                </div>
                {whatsappError ? (
                  <p className="text-xs text-red-600">{whatsappError}</p>
                ) : (
                  <p className="text-xs text-slate-500">
                    Ingresá código de área sin el 0 y el número sin el 15 (ej: 3442334343). Aquí
                    llegan los pedidos de los clientes.
                  </p>
                )}
              </div>

              {/* Datos generales del local */}
              <div className="bg-white rounded-lg border border-slate-200 p-6 space-y-6">
                <div className="flex flex-col sm:flex-row sm:items-center gap-6 pb-6 border-b border-slate-100">
                  <div className="w-20 h-20 rounded-md bg-white border border-slate-200 overflow-hidden flex items-center justify-center shrink-0 p-1">
                    {formData.logoUrl ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={toSafeImageSrc(formData.logoUrl, "/logotipo.png")}
                        alt={formData.nombre}
                        className="max-w-full max-h-full object-contain"
                      />
                    ) : (
                      <span className="text-sm font-semibold text-slate-500">HU</span>
                    )}
                  </div>

                  <div className="space-y-2">
                    <div className="text-sm font-medium text-slate-900">Logo de la tienda</div>
                    <p className="text-xs text-slate-500">
                      Se muestra en el encabezado superior, el pie de página y el panel.
                    </p>
                    <label className="inline-flex items-center gap-2 px-3.5 py-2 rounded-md border border-slate-300 bg-white hover:bg-slate-50 text-xs font-medium text-slate-700 cursor-pointer">
                      {uploadingImageField === "logo" ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      ) : (
                        <Upload className="w-3.5 h-3.5" />
                      )}
                      <span>
                        {uploadingImageField === "logo" ? "Subiendo..." : "Cambiar imagen"}
                      </span>
                      <input
                        type="file"
                        accept="image/*"
                        disabled={uploadingImageField === "logo"}
                        onChange={handleLogoFile}
                        className="hidden"
                      />
                    </label>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1.5">
                      Nombre de la tienda
                    </label>
                    <input
                      type="text"
                      value={formData.nombre}
                      onChange={(e) => setFormData({ ...formData, nombre: e.target.value })}
                      className="w-full px-3.5 py-2 rounded-md border border-slate-300 text-sm text-slate-900 focus:border-[#0f172a] outline-none"
                    />
                    <p className="text-xs text-slate-500 mt-1">
                      Aparece en el pie de página, textos legales y mensajes de pedidos.
                    </p>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1.5">
                      Correo electrónico de contacto
                    </label>
                    <input
                      type="email"
                      value={formData.email}
                      onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                      className="w-full px-3.5 py-2 rounded-md border border-slate-300 text-sm text-slate-900 focus:border-[#0f172a] outline-none"
                    />
                    <p className="text-xs text-slate-500 mt-1">
                      Visible en la página de Contacto y horarios (si lo dejás vacío se oculta).
                    </p>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1.5">
                      Teléfono visible
                    </label>
                    <input
                      type="text"
                      value={formData.telefono}
                      onChange={(e) => setFormData({ ...formData, telefono: e.target.value })}
                      className="w-full px-3.5 py-2 rounded-md border border-slate-300 text-sm text-slate-900 focus:border-[#0f172a] outline-none"
                    />
                    <p className="text-xs text-slate-500 mt-1">
                      Se muestra en Contacto y Nuestra tienda solo si activás la opción de abajo.
                    </p>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1.5">
                      Dirección del local
                    </label>
                    <input
                      type="text"
                      value={formData.direccion}
                      onChange={(e) => setFormData({ ...formData, direccion: e.target.value })}
                      className="w-full px-3.5 py-2 rounded-md border border-slate-300 text-sm text-slate-900 focus:border-[#0f172a] outline-none"
                    />
                    <p className="text-xs text-slate-500 mt-1">
                      Se muestra en Nuestra tienda, Contacto (y su mapa), Preguntas frecuentes y
                      retiro en local.
                    </p>
                  </div>

                  <div className="sm:col-span-2 rounded-md border border-slate-200 bg-slate-50/70 p-3.5">
                    <AdminToggle
                      checked={Boolean(formData.mostrarTelefonoPublico)}
                      onChange={(val) => setFormData({ ...formData, mostrarTelefonoPublico: val })}
                      label="Mostrar teléfono público para permitir llamadas"
                      description="Si está apagado, el número de teléfono para llamadas directas queda oculto en la tienda, menú móvil y contacto (se mantiene únicamente WhatsApp)."
                    />
                  </div>

                  <div className="sm:col-span-2">
                    <label className="block text-sm font-medium text-slate-700 mb-1.5">
                      Horarios de atención
                    </label>
                    <AutoResizeTextarea
                      rows={2}
                      value={formData.horarios}
                      onChange={(e) => setFormData({ ...formData, horarios: e.target.value })}
                    />
                    <p className="text-xs text-slate-500 mt-1">
                      Se muestra en Nuestra tienda, Contacto y Preguntas frecuentes. Podés separar
                      cada grupo de días en una línea o con &ldquo;|&rdquo; (ej: Lun a Vie: 8:30 a
                      12:30 · 16:00 a 20:00 | Sáb: 9:00 a 12:30 · 17:00 a 20:00).
                    </p>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1.5">
                      Instagram
                    </label>
                    <input
                      type="text"
                      value={formData.instagram}
                      onChange={(e) => setFormData({ ...formData, instagram: e.target.value })}
                      placeholder="https://instagram.com/higieneuruguay"
                      className="w-full px-3.5 py-2 rounded-md border border-slate-300 text-sm text-slate-900 focus:border-[#0f172a] outline-none"
                    />
                    <p className="text-xs text-slate-500 mt-1">
                      Enlace del ícono de Instagram en el pie de página y en Contacto.
                    </p>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1.5">
                      Facebook
                    </label>
                    <input
                      type="text"
                      value={formData.facebook}
                      onChange={(e) => setFormData({ ...formData, facebook: e.target.value })}
                      placeholder="https://facebook.com/higieneuruguay"
                      className="w-full px-3.5 py-2 rounded-md border border-slate-300 text-sm text-slate-900 focus:border-[#0f172a] outline-none"
                    />
                    <p className="text-xs text-slate-500 mt-1">
                      Enlace del ícono de Facebook en el pie de página y en Contacto.
                    </p>
                  </div>

                  <div className="sm:col-span-2">
                    <label className="block text-sm font-medium text-slate-700 mb-1.5">
                      Enlace de Google Maps (Cómo llegar)
                    </label>
                    <input
                      type="url"
                      value={formData.mapsUrl || ""}
                      onChange={(e) => setFormData({ ...formData, mapsUrl: e.target.value })}
                      placeholder="https://maps.app.goo.gl/..."
                      className="w-full px-3.5 py-2 rounded-md border border-slate-300 text-sm text-slate-900 focus:border-[#0f172a] outline-none"
                    />
                    <p className="text-xs text-slate-500 mt-1">
                      Enlace que abre el botón &ldquo;Cómo llegar&rdquo; en Nuestra tienda y en el
                      mapa de Contacto.
                    </p>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* ============================================================== */}
          {/* PESTAÑA 2: PÁGINA DE INICIO (PORTADA EDITABLE)                 */}
          {/* ============================================================== */}
          {activeTab === "inicio" && (
            <div className="space-y-6">
              {/* Hero */}
              <div className="bg-white rounded-lg border border-slate-200 p-6 space-y-5">
                <h2 className="text-base font-semibold text-slate-900 pb-3 border-b border-slate-100">
                  Portada principal (Hero)
                </h2>

                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1.5">
                    Título principal
                  </label>
                  <input
                    type="text"
                    value={formData.home.heroTitulo}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        home: { ...formData.home, heroTitulo: e.target.value },
                      })
                    }
                    className="w-full px-3.5 py-2 rounded-md border border-slate-300 text-sm text-slate-900 focus:border-[#0f172a] outline-none"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1.5">
                    Texto breve
                  </label>
                  <AutoResizeTextarea
                    rows={2}
                    value={formData.home.heroTexto}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        home: { ...formData.home, heroTexto: e.target.value },
                      })
                    }
                  />
                </div>

                <div className="space-y-3 pt-1">
                  <div className="text-sm font-medium text-slate-900">
                    Fotos del banner ({currentHeroPhotos.length})
                  </div>
                  <p className="text-xs text-slate-500">
                    Si hay 1 foto queda fija. Si cargás 2 o más, rotan automáticamente en la portada
                    cada 5 segundos (sin flechas ni puntos).
                  </p>

                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                    {currentHeroPhotos.map((photo, idx) => (
                      <div
                        key={`${photo}-${idx}`}
                        className="relative rounded-md bg-slate-100 border border-slate-200 overflow-hidden aspect-[16/10]"
                      >
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={toSafeImageSrc(photo, "/banners/hero-1.jpg")}
                          alt={`Banner ${idx + 1}`}
                          className="w-full h-full object-cover"
                        />
                        {currentHeroPhotos.length > 1 && (
                          <button
                            type="button"
                            onClick={() => handleRemoveHeroPhoto(idx)}
                            aria-label={`Quitar foto ${idx + 1}`}
                            className="absolute top-1.5 right-1.5 h-7 w-7 rounded-md bg-slate-900/75 hover:bg-red-600 text-white flex items-center justify-center cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    ))}
                  </div>

                  <div className="flex flex-wrap items-center gap-2 pt-1">
                    <label className="inline-flex items-center gap-2 px-3.5 py-2 rounded-md border border-slate-300 bg-white hover:bg-slate-50 text-xs font-medium text-slate-700 cursor-pointer">
                      {uploadingImageField === "hero" ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      ) : (
                        <Upload className="w-3.5 h-3.5" />
                      )}
                      <span>
                        {uploadingImageField === "hero" ? "Subiendo..." : "Agregar foto de banner"}
                      </span>
                      <input
                        type="file"
                        accept="image/*"
                        disabled={uploadingImageField === "hero"}
                        onChange={handleAddHeroPhotoFile}
                        className="hidden"
                      />
                    </label>
                    {(
                      [
                        { label: "Banner del local", url: "/banners/hero-1.jpg" },
                        { label: "Foto showroom", url: "/showroom/local.jpg" },
                      ] as const
                    ).map((preset) => {
                      const isIncluded = currentHeroPhotos.includes(preset.url);
                      return (
                        <button
                          key={preset.url}
                          type="button"
                          onClick={() => handleTogglePresetHeroPhoto(preset.url)}
                          className={`px-2.5 py-1.5 rounded-md border text-xs font-medium transition-colors cursor-pointer ${
                            isIncluded
                              ? "border-[#0f172a] bg-[#0f172a] text-white"
                              : "border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100"
                          }`}
                        >
                          {preset.label}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>

              {/* Sección Nuestra tienda */}
              <div className="bg-white rounded-lg border border-slate-200 p-6 space-y-5">
                <h2 className="text-base font-semibold text-slate-900 pb-3 border-b border-slate-100">
                  Sección &ldquo;Nuestra tienda&rdquo;
                </h2>

                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1.5">
                    Texto de presentación
                  </label>
                  <AutoResizeTextarea
                    rows={3}
                    value={formData.home.nuestraTiendaTexto}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        home: { ...formData.home, nuestraTiendaTexto: e.target.value },
                      })
                    }
                  />
                </div>

                <div className="flex flex-col sm:flex-row sm:items-center gap-4 pt-1">
                  <div className="w-36 h-24 rounded-md bg-slate-100 border border-slate-200 overflow-hidden shrink-0 flex items-center justify-center">
                    {formData.home.nuestraTiendaFotoUrl ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={toSafeImageSrc(
                          formData.home.nuestraTiendaFotoUrl,
                          "/showroom/local.jpg",
                        )}
                        alt="Foto del local"
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <span className="text-xs text-slate-400">Sin foto</span>
                    )}
                  </div>
                  <div className="space-y-2 flex-1">
                    <div className="text-sm font-medium text-slate-900">Foto del local</div>
                    <label className="inline-flex items-center gap-2 px-3.5 py-2 rounded-md border border-slate-300 bg-white hover:bg-slate-50 text-xs font-medium text-slate-700 cursor-pointer">
                      {uploadingImageField === "storePhoto" ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      ) : (
                        <Upload className="w-3.5 h-3.5" />
                      )}
                      <span>
                        {uploadingImageField === "storePhoto" ? "Subiendo..." : "Cambiar imagen"}
                      </span>
                      <input
                        type="file"
                        accept="image/*"
                        disabled={uploadingImageField === "storePhoto"}
                        onChange={handleStorePhotoFile}
                        className="hidden"
                      />
                    </label>
                  </div>
                </div>
              </div>

              {/* Aviso opcional barra superior */}
              <div className="bg-white rounded-lg border border-slate-200 p-6 space-y-3">
                <label className="block text-sm font-semibold text-slate-900">
                  Aviso opcional para la barra superior
                </label>
                <input
                  type="text"
                  value={formData.home.avisoBarraSuperior}
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      home: { ...formData.home, avisoBarraSuperior: e.target.value },
                    })
                  }
                  placeholder="Ej: Atención especial para clubes, consorcios y empresas."
                  className="w-full px-3.5 py-2 rounded-md border border-slate-300 text-sm text-slate-900 focus:border-[#0f172a] outline-none"
                />
                <p className="text-xs text-slate-500">
                  Si está cargado, se alterna con la promoción del carrito y el envío gratis.
                </p>
              </div>
            </div>
          )}

          {/* ============================================================== */}
          {/* PESTAÑA 2: ENVÍOS Y PAGOS (G.3, G.4, G.5)                      */}
          {/* ============================================================== */}
          {activeTab === "envios-pagos" && (
            <div className="space-y-6">
              {/* Modalidades de entrega */}
              <div className="bg-white rounded-lg border border-slate-200 p-6 space-y-5">
                <h2 className="text-base font-semibold text-slate-900 pb-3 border-b border-slate-100">
                  Modalidades de entrega
                </h2>

                <AdminToggle
                  checked={formData.retiroLocalHabilitado}
                  onChange={(val) => setFormData({ ...formData, retiroLocalHabilitado: val })}
                  label="Retiro en el local"
                  description={`Retiro sin costo en ${formData.direccion || "el local"}.`}
                />

                <div className="pt-3 border-t border-slate-100">
                  <AdminToggle
                    checked={formData.envioDomicilioHabilitado}
                    onChange={(val) => setFormData({ ...formData, envioDomicilioHabilitado: val })}
                    label="Envío / cadete a coordinar por WhatsApp"
                    description="Habilita la entrega a coordinar por WhatsApp con el cliente (sin pedir dirección obligatoria)."
                  />
                </div>

                {formData.envioDomicilioHabilitado && (
                  <div className="space-y-4 pt-2">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                      <div>
                        <label className="block text-sm font-medium text-slate-700 mb-1.5">
                          Costo de envío estándar ($ ARS)
                        </label>
                        <input
                          type="number"
                          min={0}
                          value={formData.costoEnvioBase}
                          onChange={(e) =>
                            setFormData({
                              ...formData,
                              costoEnvioBase: Number(e.target.value) || 0,
                            })
                          }
                          className="w-full px-3.5 py-2 rounded-md border border-slate-300 text-sm text-slate-900 focus:border-[#0f172a] outline-none"
                        />
                      </div>

                      <div>
                        <label className="block text-sm font-medium text-slate-700 mb-1.5">
                          Envío gratis desde ($ ARS)
                        </label>
                        <input
                          type="number"
                          min={0}
                          step={500}
                          value={formData.envioGratisDesde}
                          onChange={(e) =>
                            setFormData({
                              ...formData,
                              envioGratisDesde: Number(e.target.value) || 0,
                            })
                          }
                          className="w-full px-3.5 py-2 rounded-md border border-slate-300 text-sm text-slate-900 focus:border-[#0f172a] outline-none"
                        />
                      </div>
                    </div>

                    {formData.envioGratisDesde > 0 && (
                      <div className="p-3 rounded-md bg-slate-50 border border-slate-200 text-xs text-slate-700">
                        Mensaje automático en la tienda:{" "}
                        <strong className="text-slate-900">
                          &ldquo;Envío gratis en compras desde {money(formData.envioGratisDesde)}
                          &rdquo;
                        </strong>
                      </div>
                    )}
                  </div>
                )}
              </div>

              {/* Medios de pago informativos (G.5: sin datos bancarios ni CBU) */}
              <div className="bg-white rounded-lg border border-slate-200 p-6 space-y-5">
                <div className="pb-3 border-b border-slate-100">
                  <h2 className="text-base font-semibold text-slate-900">
                    Medios de pago aceptados
                  </h2>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Se muestran en la tienda solo como información. El pago se coordina por
                    WhatsApp.
                  </p>
                </div>

                <div className="divide-y divide-slate-100">
                  {formData.mediosPago.map((medio) => (
                    <div key={medio.id} className="py-3 first:pt-0 last:pb-0 space-y-3">
                      <AdminToggle
                        checked={medio.habilitado}
                        onChange={(val) => handleTogglePaymentMethod(medio.id, val)}
                        label={medio.nombre}
                      />

                      {medio.id === "transferencia" && medio.habilitado && (
                        <div className="pl-1 sm:pl-4 pt-1 space-y-2 max-w-md">
                          <label className="block text-xs font-medium text-slate-700">
                            Descuento por pagar con transferencia (%)
                          </label>
                          <div className="flex items-center gap-2 max-w-44">
                            <input
                              type="number"
                              min={0}
                              max={99}
                              step={1}
                              value={
                                formData.descuentoTransferenciaPorcentaje === null ||
                                formData.descuentoTransferenciaPorcentaje === undefined
                                  ? ""
                                  : formData.descuentoTransferenciaPorcentaje
                              }
                              onChange={(e) => {
                                const raw = e.target.value.trim();
                                setFormData({
                                  ...formData,
                                  descuentoTransferenciaPorcentaje:
                                    raw === "" ? null : Math.min(99, Math.max(0, Number(raw) || 0)),
                                });
                              }}
                              placeholder="Sin descuento"
                              className="w-full px-3 py-1.5 rounded-md border border-slate-300 text-sm text-slate-900 focus:border-[#0f172a] outline-none"
                            />
                            <span className="text-sm text-slate-500">%</span>
                          </div>
                          {formData.descuentoTransferenciaPorcentaje &&
                          formData.descuentoTransferenciaPorcentaje > 0 ? (
                            <p className="text-xs text-slate-600 bg-slate-50 border border-slate-200 rounded-md px-3 py-2">
                              Un producto de {money(10000)} se paga{" "}
                              <strong className="text-slate-900">
                                {money(
                                  calculateTransferPrice(
                                    10000,
                                    formData.descuentoTransferenciaPorcentaje,
                                  ),
                                )}
                              </strong>{" "}
                              con transferencia.
                            </p>
                          ) : (
                            <p className="text-xs text-slate-500">
                              Dejalo vacío si no ofrecés descuento adicional por transferencia.
                            </p>
                          )}
                        </div>
                      )}
                    </div>
                  ))}
                </div>

                <div className="pt-3 border-t border-slate-100">
                  <label className="block text-sm font-medium text-slate-700 mb-1.5">
                    Aclaración opcional para el cliente
                  </label>
                  <AutoResizeTextarea
                    rows={2}
                    value={formData.aclaracionPago}
                    onChange={(e) => setFormData({ ...formData, aclaracionPago: e.target.value })}
                    placeholder="Ej: Los datos de pago se envían por WhatsApp al confirmar el pedido."
                  />
                </div>
              </div>

              {/* Promoción del carrito con su mensaje de banner */}
              <div className="bg-white rounded-lg border border-slate-200 p-6 space-y-5">
                <h2 className="text-base font-semibold text-slate-900 pb-3 border-b border-slate-100">
                  Promoción del carrito
                </h2>

                <AdminToggle
                  checked={promoConfig.isActive}
                  onChange={(val) => setPromoConfig({ ...promoConfig, isActive: val })}
                  label="Activar promoción por monto mínimo"
                  description="Se aplica automáticamente en el carrito al superar el monto configurado."
                />

                {promoConfig.isActive && (
                  <div className="space-y-4 pt-2">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                      <div>
                        <label className="block text-sm font-medium text-slate-700 mb-1.5">
                          Superando ($ ARS)
                        </label>
                        <input
                          type="number"
                          min={0}
                          step={500}
                          value={promoConfig.thresholdAmount}
                          onChange={(e) =>
                            setPromoConfig({
                              ...promoConfig,
                              thresholdAmount: Number(e.target.value) || 0,
                            })
                          }
                          className="w-full px-3.5 py-2 rounded-md border border-slate-300 text-sm text-slate-900 focus:border-[#0f172a] outline-none"
                        />
                      </div>

                      <div>
                        <label className="block text-sm font-medium text-slate-700 mb-1.5">
                          Descuento (%)
                        </label>
                        <input
                          type="number"
                          min={0}
                          max={99}
                          value={promoConfig.discountPercent}
                          onChange={(e) =>
                            setPromoConfig({
                              ...promoConfig,
                              discountPercent: Math.min(
                                99,
                                Math.max(0, Number(e.target.value) || 0),
                              ),
                            })
                          }
                          className="w-full px-3.5 py-2 rounded-md border border-slate-300 text-sm text-slate-900 focus:border-[#0f172a] outline-none"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-slate-700 mb-1.5">
                        Mensaje de banner en la tienda
                      </label>
                      <input
                        type="text"
                        value={promoConfig.bannerText}
                        onChange={(e) =>
                          setPromoConfig({ ...promoConfig, bannerText: e.target.value })
                        }
                        className="w-full px-3.5 py-2 rounded-md border border-slate-300 text-sm text-slate-900 focus:border-[#0f172a] outline-none"
                      />
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* ============================================================== */}
          {/* PESTAÑA 3: USUARIOS DEL PANEL (PostgreSQL: SUPER_ADMIN / ADMIN) */}
          {/* ============================================================== */}
          {activeTab === "usuarios" && canManageUsers && (
            <div className="bg-white rounded-lg border border-slate-200 overflow-hidden">
              <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between gap-4">
                <div>
                  <h2 className="text-base font-semibold text-slate-900">
                    Personas con acceso al panel
                  </h2>
                  <p className="text-xs text-slate-500 mt-0.5">
                    {canManageUsers
                      ? "Como Super Administrador podés dar de alta a los gerentes de la tienda (Admin) y administrar permisos. Si alguien olvida su clave, puede recuperarla desde «¿Olvidaste tu contraseña?» en el inicio de sesión."
                      : "Solo el Super Administrador puede agregar, modificar o revocar usuarios del panel. Si olvidaste tu clave, podés restablecerla desde «¿Olvidaste tu contraseña?» en el inicio de sesión."}
                  </p>
                </div>
                {canManageUsers && (
                  <button
                    type="button"
                    onClick={openCreateUser}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md border border-slate-300 bg-white hover:bg-slate-50 text-xs font-medium text-slate-700 shrink-0 cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Agregar gerente</span>
                  </button>
                )}
              </div>

              <div className="divide-y divide-slate-100">
                {panelUsers.length === 0 ? (
                  <div className="px-6 py-8 text-center text-sm text-slate-500">
                    No hay usuarios del panel cargados todavía.
                  </div>
                ) : (
                  panelUsers.map((user) => {
                    const isCurrent = user.id === currentUserId;
                    const roleLabel =
                      user.role === "SUPER_ADMIN"
                        ? "Super Administrador"
                        : "Administrador (Gerente)";
                    return (
                      <div
                        key={user.id}
                        className="px-6 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                      >
                        <div>
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="text-sm font-medium text-slate-900">
                              {user.name || user.email}
                            </span>
                            <span
                              className={`text-[11px] font-semibold px-2 py-0.5 rounded-md border ${
                                user.role === "SUPER_ADMIN"
                                  ? "bg-cyan-50 text-cyan-800 border-cyan-200"
                                  : "bg-slate-100 text-slate-700 border-slate-200"
                              }`}
                            >
                              {roleLabel}
                            </span>
                            {isCurrent && (
                              <span className="text-xs px-2 py-0.5 rounded-md bg-emerald-50 text-emerald-700 border border-emerald-200">
                                Tu cuenta
                              </span>
                            )}
                          </div>
                          <div className="text-xs text-slate-500 mt-0.5">{user.email}</div>
                        </div>

                        {canManageUsers && (
                          <button
                            type="button"
                            onClick={() => openEditUser(user)}
                            className="px-3 py-1.5 rounded-md border border-slate-200 hover:border-slate-300 bg-white text-xs font-medium text-slate-700 cursor-pointer"
                          >
                            Editar
                          </button>
                        )}
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          )}

          {/* Barra fija inferior única con Guardar cambios (no aplica a Usuarios del panel) */}
          {activeTab !== "usuarios" && (
            <div className="fixed bottom-0 left-0 lg:left-60 right-0 bg-white border-t border-slate-200 px-6 sm:px-8 py-3.5 z-30">
              <div className="max-w-4xl mx-auto flex items-center justify-end">
                <button
                  type="submit"
                  disabled={isSaving || Boolean(uploadingImageField)}
                  className="px-5 py-2 rounded-md bg-[#06b6d4] hover:bg-[#0891b2] text-white text-sm font-medium transition-colors disabled:opacity-60 cursor-pointer"
                >
                  {isSaving ? "Guardando..." : "Guardar cambios"}
                </button>
              </div>
            </div>
          )}
        </form>
      </div>

      {/* Drawer para agregar o editar usuario del panel (solo SUPER_ADMIN) */}
      <AdminDrawer
        isOpen={userDrawerOpen}
        onClose={() => setUserDrawerOpen(false)}
        title={editingUser ? "Editar usuario del panel" : "Agregar gerente al panel"}
      >
        <form onSubmit={handleSaveUser} className="space-y-4">
          {userError && (
            <div className="p-3 rounded-md bg-red-50 border border-red-200 text-xs text-red-700">
              {userError}
            </div>
          )}

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1.5">
              Nombre y apellido *
            </label>
            <input
              type="text"
              required
              value={userName}
              onChange={(e) => setUserName(e.target.value)}
              className="w-full px-3.5 py-2 rounded-md border border-slate-300 text-sm text-slate-900"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1.5">
              Correo electrónico *
            </label>
            <input
              type="email"
              required
              disabled={Boolean(editingUser)}
              value={userEmail}
              onChange={(e) => setUserEmail(e.target.value)}
              className="w-full px-3.5 py-2 rounded-md border border-slate-300 text-sm text-slate-900 disabled:bg-slate-100 disabled:text-slate-500"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1.5">Rol</label>
            <select
              value={userRol}
              disabled={editingUser?.id === currentUserId}
              onChange={(e) => setUserRol(e.target.value as "ADMIN" | "SUPER_ADMIN")}
              className="w-full px-3.5 py-2 rounded-md border border-slate-300 text-sm text-slate-900 bg-white disabled:bg-slate-100"
            >
              <option value="ADMIN">Administrador / Gerente (Tienda, catálogo y pedidos)</option>
              <option value="SUPER_ADMIN">Super Administrador (Acceso total y usuarios)</option>
            </select>
          </div>

          {!editingUser ? (
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1.5">
                Contraseña inicial *
              </label>
              <div className="relative">
                <input
                  type={showUserPassword ? "text" : "password"}
                  required
                  minLength={8}
                  value={userPassword}
                  onChange={(e) => setUserPassword(e.target.value)}
                  placeholder="Mínimo 8 caracteres"
                  className="w-full pl-3.5 pr-10 py-2 rounded-md border border-slate-300 text-sm text-slate-900"
                />
                <button
                  type="button"
                  onClick={() => setShowUserPassword((prev) => !prev)}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 p-1 cursor-pointer"
                  aria-label={showUserPassword ? "Ocultar contraseña" : "Ver contraseña"}
                >
                  {showUserPassword ? <Eye className="w-4 h-4" /> : <EyeOff className="w-4 h-4" />}
                </button>
              </div>
            </div>
          ) : (
            <div className="pt-2 border-t border-slate-100 space-y-2.5">
              {!isChangingUserPassword ? (
                <div className="flex items-center justify-between gap-3 rounded-md border border-slate-200 bg-slate-50/70 px-3.5 py-2.5">
                  <div>
                    <div className="text-xs font-medium text-slate-800">Contraseña</div>
                    <p className="text-[11px] text-slate-500">
                      Se mantiene la clave actual salvo que necesites asignarle una nueva.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setIsChangingUserPassword(true);
                      setUserPassword("");
                      setShowUserPassword(false);
                      setUserError("");
                    }}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md border border-slate-300 bg-white hover:bg-slate-50 text-xs font-medium text-slate-700 shrink-0 cursor-pointer"
                  >
                    <KeyRound className="w-3.5 h-3.5" />
                    <span>Cambiar contraseña</span>
                  </button>
                </div>
              ) : (
                <div className="rounded-md border border-slate-200 bg-slate-50/70 p-3.5 space-y-2.5">
                  <label className="block text-xs font-semibold text-slate-800">
                    Nueva contraseña (opcional)
                  </label>
                  <div className="relative">
                    <input
                      type={showUserPassword ? "text" : "password"}
                      minLength={8}
                      value={userPassword}
                      onChange={(e) => setUserPassword(e.target.value)}
                      placeholder="Dejá vacío para mantener la actual (mín. 8 caracteres)"
                      className="w-full pl-3.5 pr-10 py-2 rounded-md border border-slate-300 bg-white text-sm text-slate-900"
                    />
                    <button
                      type="button"
                      onClick={() => setShowUserPassword((prev) => !prev)}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 p-1 cursor-pointer"
                      aria-label={showUserPassword ? "Ocultar contraseña" : "Ver contraseña"}
                    >
                      {showUserPassword ? (
                        <Eye className="w-4 h-4" />
                      ) : (
                        <EyeOff className="w-4 h-4" />
                      )}
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}

          {editingUser && canRevokeUser(editingUser) && (
            <div className="pt-4 border-t border-slate-200 flex items-center justify-end">
              <button
                type="button"
                onClick={() => setConfirmDeleteUser(true)}
                className="px-3 py-1.5 rounded-md border border-red-200 text-red-700 hover:bg-red-50 text-xs font-medium cursor-pointer"
              >
                Quitar acceso al panel
              </button>
            </div>
          )}

          <div className="pt-4 border-t border-slate-200 flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={() => setUserDrawerOpen(false)}
              className="px-4 py-2 rounded-md border border-slate-300 text-slate-700 text-sm font-medium cursor-pointer"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={isSavingUser}
              className="px-4 py-2 rounded-md bg-[#06b6d4] hover:bg-[#0891b2] text-white text-sm font-medium disabled:opacity-60 cursor-pointer"
            >
              {isSavingUser ? "Guardando..." : editingUser ? "Guardar" : "Agregar"}
            </button>
          </div>
        </form>
      </AdminDrawer>

      <ConfirmDeleteModal
        isOpen={confirmDeleteUser}
        onClose={() => setConfirmDeleteUser(false)}
        onConfirm={handleDeleteUser}
        title="Quitar acceso al panel"
        itemName={editingUser?.name || editingUser?.email || ""}
      />
    </div>
  );
}
