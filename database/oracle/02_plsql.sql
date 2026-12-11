-- ============================================================================
-- OBJETOS PL/SQL ORIGINALES DEL PROYECTO
-- (funcion de comision, paquete de gestion de productos y triggers)
-- Ejecutar DESPUES de 01_schema.sql
-- ============================================================================

SET SERVEROUTPUT ON;

-- ----------------------------------------------------------------------------
-- FUNCION: comision de la plataforma (5%)
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION fn_obtener_comision_plataforma
RETURN NUMBER IS
    v_comision CONSTANT NUMBER(4,2) := 0.05;
BEGIN
    RETURN v_comision;
END fn_obtener_comision_plataforma;
/

-- ----------------------------------------------------------------------------
-- PAQUETE: gestion de productos (cabecera)
-- ----------------------------------------------------------------------------
CREATE OR REPLACE PACKAGE PKG_GESTION_PRODUCTOS AS

    FUNCTION fn_calcular_variacion (
        p_precio_anterior NUMBER,
        p_precio_nuevo    NUMBER
    ) RETURN NUMBER;

    PROCEDURE sp_actualizar_precio_producto (
        p_id_producto  NUMBER,
        p_nuevo_precio NUMBER
    );

END PKG_GESTION_PRODUCTOS;
/

-- ----------------------------------------------------------------------------
-- PAQUETE: gestion de productos (cuerpo)
-- ----------------------------------------------------------------------------
CREATE OR REPLACE PACKAGE BODY PKG_GESTION_PRODUCTOS AS

    FUNCTION fn_validar_monto (p_monto NUMBER) RETURN BOOLEAN IS
    BEGIN
        IF p_monto < 0 THEN
            RETURN FALSE;
        END IF;
        RETURN TRUE;
    END fn_validar_monto;

    FUNCTION fn_calcular_variacion (
        p_precio_anterior NUMBER,
        p_precio_nuevo    NUMBER
    ) RETURN NUMBER IS
        v_variacion NUMBER(6,2);
    BEGIN
        IF NOT fn_validar_monto(p_precio_nuevo) THEN
            RAISE_APPLICATION_ERROR(-20001, 'El precio nuevo no puede ser negativo.');
        END IF;

        IF p_precio_anterior = 0 THEN
            RETURN 100;
        END IF;

        v_variacion := ROUND(((p_precio_nuevo - p_precio_anterior) / p_precio_anterior) * 100, 1);
        RETURN v_variacion;
    END fn_calcular_variacion;

    PROCEDURE sp_actualizar_precio_producto (
        p_id_producto  NUMBER,
        p_nuevo_precio NUMBER
    ) IS
        v_precio_actual   PRODUCTO.PRECIO%TYPE;
        v_variacion_calc  NUMBER(6,2);
    BEGIN
        SELECT PRECIO
        INTO v_precio_actual
        FROM PRODUCTO
        WHERE ID_PRODUCTO = p_id_producto;

        IF p_nuevo_precio = v_precio_actual THEN
            RAISE_APPLICATION_ERROR(-20003, 'El precio ingresado es identico al valor actual del producto.');
        END IF;

        v_variacion_calc := fn_calcular_variacion(v_precio_actual, p_nuevo_precio);

        UPDATE PRODUCTO
        SET PRECIO = p_nuevo_precio
        WHERE ID_PRODUCTO = p_id_producto;

    EXCEPTION
        WHEN NO_DATA_FOUND THEN
            RAISE_APPLICATION_ERROR(-20002, 'El producto con ID ' || p_id_producto || ' no existe en el catalogo.');
    END sp_actualizar_precio_producto;

END PKG_GESTION_PRODUCTOS;
/

-- ----------------------------------------------------------------------------
-- TRIGGER: auditoria de precios (nivel de fila)
-- ----------------------------------------------------------------------------
CREATE OR REPLACE TRIGGER TRG_AUDITORIA_PRECIOS
AFTER UPDATE OF PRECIO ON PRODUCTO
FOR EACH ROW
DECLARE
    v_variacion NUMBER(6,2);
BEGIN
    IF :OLD.PRECIO <> :NEW.PRECIO THEN
        v_variacion := PKG_GESTION_PRODUCTOS.fn_calcular_variacion(:OLD.PRECIO, :NEW.PRECIO);

        INSERT INTO HISTORIAL_PRECIO_PRODUCTO (
            ID_PRODUCTO, PRECIO_ANTERIOR, PRECIO_NUEVO, PORCENTAJE_VARIACION, FECHA_CAMBIO
        ) VALUES (
            :NEW.ID_PRODUCTO, :OLD.PRECIO, :NEW.PRECIO, v_variacion, SYSDATE
        );
    END IF;
END;
/

-- ----------------------------------------------------------------------------
-- TRIGGER: impedir borrado fisico de productos (nivel de sentencia)
-- ----------------------------------------------------------------------------
CREATE OR REPLACE TRIGGER TRG_PREVENIR_BORRADO_PRODUCTOS
BEFORE DELETE ON PRODUCTO
BEGIN
    RAISE_APPLICATION_ERROR(
        -20005,
        'Operacion rechazada: los productos no pueden eliminarse fisicamente. Cambie su estado.'
    );
END;
/

PROMPT Objetos PL/SQL originales creados correctamente.
